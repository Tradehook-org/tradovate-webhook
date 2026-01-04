/**
 * Webhook HTTP Handler
 * 
 * Handles incoming webhook requests from TradingView and routes them to Tradovate.
 */

import { Request, Response } from 'express';
import * as db from '../db';
import { 
  parseTradingViewAlert, 
  executeTrade, 
  validateIpAddress,
  TradingViewAlert,
} from './parser';
import { checkRiskLimits } from './riskCheck';
import { pqDecrypt, pqEncrypt, decryptFromStorage } from '../crypto/pqc';
import { TradovateClient, Environment } from '../tradovate/client';
import { notifyTokenRefreshFailed, notifyAccountDisconnected } from '../_core/notificationService';

// Token refresh buffer - refresh if token expires within this time (5 minutes)
const TOKEN_REFRESH_BUFFER_MS = 5 * 60 * 1000;

/**
 * Refresh Tradovate access token using stored credentials
 * @returns New access token or null if refresh failed
 */
async function refreshAccessToken(
  tradovateAccount: any,
  encryptionKey: any,
  privateKey: string
): Promise<{ accessToken: string; expiresAt: Date } | null> {
  try {
    console.log(`[Webhook] Refreshing access token for account ${tradovateAccount.id}...`);
    
    // Decrypt stored credentials
    const username = pqDecrypt(JSON.parse(tradovateAccount.encryptedUsername!), privateKey);
    const password = pqDecrypt(JSON.parse(tradovateAccount.encryptedPassword!), privateKey);
    const cid = parseInt(pqDecrypt(JSON.parse(tradovateAccount.encryptedCid!), privateKey));
    const sec = pqDecrypt(JSON.parse(tradovateAccount.encryptedSec!), privateKey);
    
    // Create client and authenticate
    const client = new TradovateClient(tradovateAccount.environment as Environment);
    const authResponse = await client.authenticate({
      name: username,
      password,
      cid,
      sec,
    });
    
    // Check for 2FA requirement
    if (authResponse['p-ticket']) {
      console.error(`[Webhook] Token refresh requires 2FA - cannot auto-refresh`);
      
      // Notify user that they need to re-authenticate
      await notifyTokenRefreshFailed(
        tradovateAccount.userId,
        tradovateAccount.accountName || `Account ${tradovateAccount.id}`,
        'Two-factor authentication is required. Please disable 2FA for API access or reconnect your account.'
      );
      
      return null;
    }
    
    const newAccessToken = authResponse.accessToken;
    const newExpiresAt = new Date(authResponse.expirationTime);
    
    // Encrypt and store new token
    const encryptedAccessToken = pqEncrypt(newAccessToken, encryptionKey.publicKey!);
    const encryptedMdAccessToken = authResponse.mdAccessToken 
      ? pqEncrypt(authResponse.mdAccessToken, encryptionKey.publicKey!)
      : null;
    
    await db.updateTradovateAccountTokens(
      tradovateAccount.id,
      JSON.stringify(encryptedAccessToken),
      encryptedMdAccessToken ? JSON.stringify(encryptedMdAccessToken) : null,
      newExpiresAt
    );
    
    console.log(`[Webhook] Token refreshed successfully, expires at ${newExpiresAt.toISOString()}`);
    
    return {
      accessToken: newAccessToken,
      expiresAt: newExpiresAt,
    };
  } catch (error: any) {
    console.error(`[Webhook] Failed to refresh token:`, error.message);
    
    // Notify user of the failure
    await notifyTokenRefreshFailed(
      tradovateAccount.userId,
      tradovateAccount.accountName || `Account ${tradovateAccount.id}`,
      `Authentication failed: ${error.message}`
    );
    
    return null;
  }
}

/**
 * Check if token needs refresh
 */
function tokenNeedsRefresh(tokenExpiresAt: Date | null): boolean {
  if (!tokenExpiresAt) return true;
  const now = new Date();
  const expiresAt = new Date(tokenExpiresAt);
  return now.getTime() >= expiresAt.getTime() - TOKEN_REFRESH_BUFFER_MS;
}

/**
 * Main webhook handler
 */
export async function handleWebhook(req: Request, res: Response) {
  const { token } = req.params;
  const sourceIp = req.ip || req.headers['x-forwarded-for'] as string || 'unknown';
  const receivedAt = new Date();

  // Log the incoming request
  console.log(`[Webhook] Received request for token: ${token?.substring(0, 8)}... from IP: ${sourceIp}`);

  try {
    // 1. Find the webhook by token
    const webhook = await db.getWebhookByToken(token);
    
    if (!webhook) {
      console.log(`[Webhook] Token not found: ${token?.substring(0, 8)}...`);
      return res.status(404).json({ error: 'Webhook not found' });
    }

    if (!webhook.isActive) {
      console.log(`[Webhook] Webhook is inactive: ${webhook.id}`);
      return res.status(403).json({ error: 'Webhook is disabled' });
    }

    // 1.5. Check subscription status - CRITICAL PAYWALL CHECK
    const hasSubscription = await db.hasActiveSubscription(webhook.userId);
    if (!hasSubscription) {
      console.log(`[Webhook] User ${webhook.userId} does not have active subscription`);
      
      await db.createTradeExecution({
        webhookId: webhook.id,
        userId: webhook.userId,
        tradovateAccountId: webhook.tradovateAccountId,
        rawPayload: JSON.stringify(req.body),
        executionStatus: 'error',
        errorMessage: 'Active subscription required to execute trades',
        sourceIp,
      });
      
      await db.incrementWebhookStats(webhook.id, false);
      
      return res.status(402).json({ 
        error: 'Payment Required', 
        message: 'Active subscription required to execute trades. Please subscribe at /subscription' 
      });
    }

    // 2. Check IP whitelist if required
    if (webhook.requireIpWhitelist) {
      const whitelist = await db.getIpWhitelistByUser(webhook.userId);
      const settings = await db.getSecuritySettings(webhook.userId);
      
      // Add TradingView IPs if allowed
      const effectiveWhitelist = settings?.allowTradingViewIps 
        ? [
            ...whitelist,
            { ipAddress: '52.89.214.238', isActive: true },
            { ipAddress: '34.212.75.30', isActive: true },
            { ipAddress: '54.218.53.128', isActive: true },
            { ipAddress: '52.32.178.7', isActive: true },
          ]
        : whitelist;

      const normalizedWhitelist = effectiveWhitelist.map(w => ({
          ipAddress: w.ipAddress,
          cidrRange: 'cidrRange' in w ? (w.cidrRange || undefined) : undefined,
          isActive: w.isActive,
        }));

      if (!validateIpAddress(sourceIp, normalizedWhitelist)) {
        console.log(`[Webhook] IP not whitelisted: ${sourceIp}`);
        
        // Log the failed attempt
        await db.createTradeExecution({
          webhookId: webhook.id,
          userId: webhook.userId,
          tradovateAccountId: webhook.tradovateAccountId,
          rawPayload: JSON.stringify(req.body),
          executionStatus: 'error',
          errorMessage: `IP address ${sourceIp} not whitelisted`,
          sourceIp,
        });
        
        await db.incrementWebhookStats(webhook.id, false);
        
        return res.status(403).json({ error: 'IP address not whitelisted' });
      }
    }

    // 3. Parse the TradingView alert
    let alert: TradingViewAlert;
    try {
      alert = parseTradingViewAlert(req.body);
      console.log(`[Webhook] Parsed alert:`, alert);
    } catch (parseError: any) {
      console.log(`[Webhook] Failed to parse alert:`, parseError.message);
      
      await db.createTradeExecution({
        webhookId: webhook.id,
        userId: webhook.userId,
        tradovateAccountId: webhook.tradovateAccountId,
        rawPayload: JSON.stringify(req.body),
        executionStatus: 'error',
        errorMessage: `Parse error: ${parseError.message}`,
        sourceIp,
      });
      
      await db.incrementWebhookStats(webhook.id, false);
      
      return res.status(400).json({ error: parseError.message });
    }

    // 4. Get the Tradovate account
    const tradovateAccount = await db.getTradovateAccountById(webhook.tradovateAccountId);
    
    if (!tradovateAccount) {
      console.log(`[Webhook] Tradovate account not found: ${webhook.tradovateAccountId}`);
      
      await db.createTradeExecution({
        webhookId: webhook.id,
        userId: webhook.userId,
        tradovateAccountId: webhook.tradovateAccountId,
        rawPayload: JSON.stringify(req.body),
        ticker: alert.ticker,
        action: alert.action as 'buy' | 'sell',
        sentiment: alert.sentiment,
        quantity: typeof alert.quantity === 'number' ? alert.quantity : parseInt(String(alert.quantity)),
        alertPrice: String(alert.price),
        alertTime: alert.time,
        executionStatus: 'error',
        errorMessage: 'Tradovate account not found',
        sourceIp,
      });
      
      await db.incrementWebhookStats(webhook.id, false);
      
      return res.status(404).json({ error: 'Tradovate account not found' });
    }

    if (!tradovateAccount.isActive) {
      console.log(`[Webhook] Tradovate account is inactive: ${tradovateAccount.id}`);
      
      await db.createTradeExecution({
        webhookId: webhook.id,
        userId: webhook.userId,
        tradovateAccountId: webhook.tradovateAccountId,
        rawPayload: JSON.stringify(req.body),
        ticker: alert.ticker,
        action: alert.action as 'buy' | 'sell',
        sentiment: alert.sentiment,
        quantity: typeof alert.quantity === 'number' ? alert.quantity : parseInt(String(alert.quantity)),
        alertPrice: String(alert.price),
        alertTime: alert.time,
        executionStatus: 'error',
        errorMessage: 'Tradovate account is disabled',
        sourceIp,
      });
      
      await db.incrementWebhookStats(webhook.id, false);
      
      return res.status(403).json({ error: 'Tradovate account is disabled' });
    }

    // 4.5. CHECK RISK LIMITS AND KILL SWITCH - CRITICAL SAFETY GATE
    const riskCheck = await checkRiskLimits(
      tradovateAccount.id,
      webhook.userId,
      webhook.id,
      JSON.stringify(req.body),
      {
        ticker: alert.ticker,
        action: alert.action,
        quantity: typeof alert.quantity === 'number' ? alert.quantity : parseInt(String(alert.quantity)),
        price: alert.price,
        time: alert.time,
        sentiment: alert.sentiment,
      },
      sourceIp
    );

    if (!riskCheck.allowed) {
      console.log(`[Webhook] Trade BLOCKED by risk check: ${riskCheck.reason}`);
      
      return res.status(403).json({
        error: 'Risk limit exceeded',
        reason: riskCheck.reason,
        killSwitchActive: riskCheck.riskSettings?.killSwitchActive || false,
      });
    }


    // 5. Get encryption key and decrypt credentials
    let accessToken: string;
    let tokenExpiresAt: Date;
    
    try {
      const encryptionKey = await db.getEncryptionKeyById(tradovateAccount.encryptionKeyId!);
      if (!encryptionKey) {
        throw new Error('Encryption key not found');
      }

      const privateKey = decryptFromStorage(
        encryptionKey.encryptedPrivateKey!, 
        process.env.JWT_SECRET || 'default-key'
      );
      
      // Check if token needs refresh
      if (tokenNeedsRefresh(tradovateAccount.tokenExpiresAt)) {
        console.log(`[Webhook] Token expired or expiring soon, attempting refresh...`);
        
        const refreshResult = await refreshAccessToken(tradovateAccount, encryptionKey, privateKey);
        
        if (refreshResult) {
          accessToken = refreshResult.accessToken;
          tokenExpiresAt = refreshResult.expiresAt;
        } else {
          // Try to use existing token anyway - it might still work for a short time
          console.log(`[Webhook] Token refresh failed, attempting with existing token...`);
          accessToken = pqDecrypt(JSON.parse(tradovateAccount.encryptedAccessToken!), privateKey);
          tokenExpiresAt = tradovateAccount.tokenExpiresAt!;
        }
      } else {
        // Token is still valid, use it
        accessToken = pqDecrypt(JSON.parse(tradovateAccount.encryptedAccessToken!), privateKey);
        tokenExpiresAt = tradovateAccount.tokenExpiresAt!;
      }
    } catch (decryptError: any) {
      console.log(`[Webhook] Failed to decrypt credentials:`, decryptError.message);
      
      await db.createTradeExecution({
        webhookId: webhook.id,
        userId: webhook.userId,
        tradovateAccountId: webhook.tradovateAccountId,
        rawPayload: JSON.stringify(req.body),
        ticker: alert.ticker,
        action: alert.action as 'buy' | 'sell',
        sentiment: alert.sentiment,
        quantity: typeof alert.quantity === 'number' ? alert.quantity : parseInt(String(alert.quantity)),
        alertPrice: String(alert.price),
        alertTime: alert.time,
        executionStatus: 'error',
        errorMessage: 'Failed to decrypt account credentials',
        sourceIp,
      });
      
      await db.incrementWebhookStats(webhook.id, false);
      
      return res.status(500).json({ error: 'Failed to decrypt account credentials' });
    }

    // 6. Create trade execution record
    const executionId = await db.createTradeExecution({
      webhookId: webhook.id,
      userId: webhook.userId,
      tradovateAccountId: webhook.tradovateAccountId,
      rawPayload: JSON.stringify(req.body),
      ticker: alert.ticker,
      action: alert.action as 'buy' | 'sell',
      sentiment: alert.sentiment,
      quantity: typeof alert.quantity === 'number' ? alert.quantity : parseInt(String(alert.quantity)),
      alertPrice: String(alert.price),
      alertTime: alert.time,
      executionStatus: 'pending',
      sourceIp,
      receivedAt,
    });

    // 7. Execute the trade
    console.log(`[Webhook] Executing trade for webhook ${webhook.id}...`);
    
    const result = await executeTrade(
      alert,
      {
        id: webhook.id,
        userId: webhook.userId,
        tradovateAccountId: webhook.tradovateAccountId,
        webhookToken: webhook.webhookToken,
        strategyName: webhook.strategyName,
        symbolOverride: webhook.symbolOverride || undefined,
        defaultQuantity: webhook.defaultQuantity || 1,
        useAlertQuantity: webhook.useAlertQuantity,
        maxQuantity: webhook.maxQuantity || undefined,
        orderType: webhook.orderType as 'market' | 'limit' | 'stop' | 'stop_limit',
        requireIpWhitelist: webhook.requireIpWhitelist,
        requireSignature: webhook.requireSignature,
        isActive: webhook.isActive,
      },
      {
        id: tradovateAccount.id,
        userId: tradovateAccount.userId,
        tradovateAccountId: tradovateAccount.tradovateAccountId!,
        accountSpec: tradovateAccount.accountSpec!,
        environment: tradovateAccount.environment as Environment,
        accessToken,
        tokenExpiresAt: tokenExpiresAt!,
      }
    );

    // 8. Update execution record
    await db.updateTradeExecutionStatus(
      executionId,
      result.success ? 'sent' : 'error',
      result.orderId,
      result.error
    );

    // 9. Update webhook stats
    await db.incrementWebhookStats(webhook.id, result.success);

    // 10. Create audit log
    await db.createAuditLog({
      userId: webhook.userId,
      eventType: result.success ? 'trade_placed' : 'trade_failed',
      description: result.success 
        ? `Trade executed: ${alert.action} ${result.details.quantity} ${result.details.tradovateSymbol}`
        : `Trade failed: ${result.error}`,
      metadata: {
        webhookId: webhook.id,
        executionId,
        alert,
        result: result.details,
      },
      ipAddress: sourceIp,
    });

    console.log(`[Webhook] Trade execution ${result.success ? 'successful' : 'failed'}:`, result);

    // 11. Return response
    if (result.success) {
      return res.status(200).json({
        success: true,
        orderId: result.orderId,
        details: result.details,
      });
    } else {
      return res.status(400).json({
        success: false,
        error: result.error,
        details: result.details,
      });
    }

  } catch (error: any) {
    console.error(`[Webhook] Unexpected error:`, error);
    
    // Sanitize error - don't expose internal details to external callers
    return res.status(500).json({
      error: 'Internal server error',
      message: 'An unexpected error occurred while processing the webhook',
    });
  }
}

/**
 * Health check endpoint for webhooks
 */
export async function webhookHealthCheck(req: Request, res: Response) {
  return res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'tradovate-webhook',
  });
}
