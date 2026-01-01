# Tradovate Trade Execution Engine

This document provides the complete, ready-to-deploy code for the Trade Execution Engine, including the webhook listener and Tradovate API integration. The engine is designed to receive TradingView alerts and execute trades on Tradovate accounts, supporting both demo and live environments, as well as prop firm accounts.

## **1. Webhook Handler (`/server/webhook/handler.ts`)**

This is the entry point for all incoming TradingView alerts. It handles webhook token validation, IP whitelisting, alert parsing, and orchestrates the trade execution flow.

```typescript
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
import { pqDecrypt, decryptFromStorage } from '../crypto/pqc';
import { Environment } from '../tradovate/client';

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

    // 5. Decrypt access token
    let accessToken: string;
    try {
      const encryptionKey = await db.getEncryptionKeyById(tradovateAccount.encryptionKeyId!);
      if (!encryptionKey) {
        throw new Error('Encryption key not found');
      }

      const privateKey = decryptFromStorage(
        encryptionKey.encryptedPrivateKey!, 
        process.env.JWT_SECRET || 'default-key'
      );
      accessToken = pqDecrypt(JSON.parse(tradovateAccount.encryptedAccessToken!), privateKey);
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
        tokenExpiresAt: tradovateAccount.tokenExpiresAt!,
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
    
    return res.status(500).json({
      error: 'Internal server error',
      message: error.message,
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
```

## **2. Webhook Parser (`/server/webhook/parser.ts`)**

This file contains the core logic for parsing TradingView alerts, mapping symbols, calculating quantities, and executing trades via the Tradovate API.

```typescript
/**
 * TradingView Webhook Parser and Trade Routing Engine
 * 
 * Parses incoming TradingView alert JSON and routes trades to Tradovate.
 */

import { TradovateClient, PlaceOrderRequest, Environment } from '../tradovate/client';
import { pqDecrypt, EncryptedData } from '../crypto/pqc';

/**
 * TradingView Alert JSON Format
 */
export interface TradingViewAlert {
  ticker: string;
  action: string; // "buy" or "sell"
  sentiment: string; // "long", "short", "flat"
  quantity: string | number;
  price: string | number;
  time: string;
}

/**
 * Webhook configuration from database
 */
export interface WebhookConfig {
  id: number;
  userId: number;
  tradovateAccountId: number;
  webhookToken: string;
  strategyName: string;
  symbolOverride?: string;
  defaultQuantity: number;
  useAlertQuantity: boolean;
  maxQuantity?: number;
  orderType: 'market' | 'limit' | 'stop' | 'stop_limit';
  requireIpWhitelist: boolean;
  requireSignature: boolean;
  isActive: boolean;
}

/**
 * Tradovate account credentials (decrypted)
 */
export interface TradovateAccountConfig {
  id: number;
  userId: number;
  tradovateAccountId: number;
  accountSpec: string;
  environment: Environment;
  accessToken: string;
  tokenExpiresAt: Date;
}

/**
 * Trade execution result
 */
export interface TradeExecutionResult {
  success: boolean;
  orderId?: number;
  error?: string;
  details: {
    ticker: string;
    action: string;
    quantity: number;
    orderType: string;
    price?: number;
    tradovateSymbol: string;
    timestamp: Date;
  };
}

/**
 * Parse and validate TradingView alert JSON
 */
export function parseTradingViewAlert(payload: string | object): TradingViewAlert {
  let data: any;
  
  if (typeof payload === 'string') {
    try {
      data = JSON.parse(payload);
    } catch (e) {
      throw new Error('Invalid JSON payload');
    }
  } else {
    data = payload;
  }

  // Validate required fields
  const requiredFields = ['ticker', 'action', 'sentiment', 'quantity', 'price', 'time'];
  const missingFields = requiredFields.filter(field => !(field in data));
  
  if (missingFields.length > 0) {
    throw new Error(`Missing required fields: ${missingFields.join(', ')}`);
  }

  // Normalize action to lowercase
  const action = String(data.action).toLowerCase();
  if (!['buy', 'sell'].includes(action)) {
    throw new Error(`Invalid action: ${data.action}. Must be 'buy' or 'sell'`);
  }

  // Normalize sentiment to lowercase
  const sentiment = String(data.sentiment).toLowerCase();
  if (!['long', 'short', 'flat'].includes(sentiment)) {
    throw new Error(`Invalid sentiment: ${data.sentiment}. Must be 'long', 'short', or 'flat'`);
  }

  // Parse quantity
  const quantity = typeof data.quantity === 'string' 
    ? parseFloat(data.quantity) 
    : Number(data.quantity);
  
  if (isNaN(quantity) || quantity <= 0) {
    throw new Error(`Invalid quantity: ${data.quantity}`);
  }

  // Parse price
  const price = typeof data.price === 'string'
    ? parseFloat(data.price)
    : Number(data.price);

  return {
    ticker: String(data.ticker).toUpperCase(),
    action,
    sentiment,
    quantity,
    price,
    time: String(data.time),
  };
}

/**
 * Map TradingView ticker to Tradovate symbol
 * TradingView uses different symbol formats than Tradovate
 */
export function mapTickerToTradovateSymbol(ticker: string, symbolOverride?: string): string {
  if (symbolOverride) {
    return symbolOverride;
  }

  // Common mappings from TradingView to Tradovate
  const symbolMappings: Record<string, string> = {
    // E-mini S&P 500
    'ES1!': 'ESH5', // Front month - update as needed
    'ES': 'ESH5',
    // E-mini Nasdaq
    'NQ1!': 'NQH5',
    'NQ': 'NQH5',
    // E-mini Dow
    'YM1!': 'YMH5',
    'YM': 'YMH5',
    // E-mini Russell
    'RTY1!': 'RTYH5',
    'RTY': 'RTYH5',
    // Micro E-mini S&P 500
    'MES1!': 'MESH5',
    'MES': 'MESH5',
    // Micro E-mini Nasdaq
    'MNQ1!': 'MNQH5',
    'MNQ': 'MNQH5',
    // Micro E-mini Dow
    'MYM1!': 'MYMH5',
    'MYM': 'MYMH5',
    // Crude Oil
    'CL1!': 'CLH5',
    'CL': 'CLH5',
    // Gold
    'GC1!': 'GCH5',
    'GC': 'GCH5',
    // Silver
    'SI1!': 'SIH5',
    'SI': 'SIH5',
    // Euro FX
    '6E1!': '6EH5',
    '6E': '6EH5',
    // British Pound
    '6B1!': '6BH5',
    '6B': '6BH5',
    // Japanese Yen
    '6J1!': '6JH5',
    '6J': '6JH5',
    // Natural Gas
    'NG1!': 'NGH5',
    'NG': 'NGH5',
    // Corn
    'ZC1!': 'ZCH5',
    'ZC': 'ZCH5',
    // Soybeans
    'ZS1!': 'ZSH5',
    'ZS': 'ZSH5',
    // Wheat
    'ZW1!': 'ZWH5',
    'ZW': 'ZWH5',
    // 10-Year Note
    'ZN1!': 'ZNH5',
    'ZN': 'ZNH5',
    // 30-Year Bond
    'ZB1!': 'ZBH5',
    'ZB': 'ZBH5',
  };

  // Check if we have a direct mapping
  const upperTicker = ticker.toUpperCase();
  if (symbolMappings[upperTicker]) {
    return symbolMappings[upperTicker];
  }

  // If no mapping found, return the ticker as-is
  // User should configure symbolOverride for custom mappings
  return upperTicker;
}

/**
 * Map order type from webhook config to Tradovate format
 */
function mapOrderType(orderType: string): PlaceOrderRequest['orderType'] {
  const mapping: Record<string, PlaceOrderRequest['orderType']> = {
    'market': 'Market',
    'limit': 'Limit',
    'stop': 'Stop',
    'stop_limit': 'StopLimit',
  };
  return mapping[orderType] || 'Market';
}

/**
 * Calculate the quantity to trade based on webhook config and alert
 */
function calculateQuantity(
  alert: TradingViewAlert,
  config: WebhookConfig
): number {
  let quantity: number;

  if (config.useAlertQuantity && alert.quantity) {
    quantity = typeof alert.quantity === 'string' 
      ? parseInt(alert.quantity, 10) 
      : alert.quantity;
  } else {
    quantity = config.defaultQuantity || 1;
  }

  // Apply max quantity limit if set
  if (config.maxQuantity && quantity > config.maxQuantity) {
    quantity = config.maxQuantity;
  }

  return Math.max(1, Math.floor(quantity));
}

/**
 * Execute a trade based on TradingView alert
 */
export async function executeTrade(
  alert: TradingViewAlert,
  webhookConfig: WebhookConfig,
  accountConfig: TradovateAccountConfig
): Promise<TradeExecutionResult> {
  const client = new TradovateClient(accountConfig.environment);
  
  // Set the access token
  client.setAccessToken(
    accountConfig.accessToken,
    undefined,
    accountConfig.tokenExpiresAt
  );

  // Check if token is expired
  if (client.isTokenExpired()) {
    return {
      success: false,
      error: 'Access token expired. Please reconnect your Tradovate account.',
      details: {
        ticker: alert.ticker,
        action: alert.action,
        quantity: 0,
        orderType: webhookConfig.orderType,
        tradovateSymbol: '',
        timestamp: new Date(),
      },
    };
  }

  // Map ticker to Tradovate symbol
  const tradovateSymbol = mapTickerToTradovateSymbol(
    alert.ticker,
    webhookConfig.symbolOverride || undefined
  );

  // Calculate quantity
  const quantity = calculateQuantity(alert, webhookConfig);

  // Build order request
  const orderRequest: PlaceOrderRequest = {
    accountId: accountConfig.tradovateAccountId,
    accountSpec: accountConfig.accountSpec,
    action: alert.action.toLowerCase() === 'buy' ? 'Buy' : 'Sell',
    symbol: tradovateSymbol,
    orderQty: quantity,
    orderType: mapOrderType(webhookConfig.orderType),
    isAutomated: true,
    text: `TV Alert: ${webhookConfig.strategyName}`,
  };

  // Add price for limit orders
  if (webhookConfig.orderType === 'limit' && alert.price) {
    orderRequest.price = typeof alert.price === 'string' 
      ? parseFloat(alert.price) 
      : alert.price;
  }

  // Add stop price for stop orders
  if (['stop', 'stop_limit'].includes(webhookConfig.orderType) && alert.price) {
    orderRequest.stopPrice = typeof alert.price === 'string'
      ? parseFloat(alert.price)
      : alert.price;
  }

  try {
    const result = await client.placeOrder(orderRequest);

    return {
      success: true,
      orderId: result.orderId,
      details: {
        ticker: alert.ticker,
        action: alert.action,
        quantity,
        orderType: webhookConfig.orderType,
        price: orderRequest.price || orderRequest.stopPrice,
        tradovateSymbol,
        timestamp: new Date(),
      },
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Failed to place order',
      details: {
        ticker: alert.ticker,
        action: alert.action,
        quantity,
        orderType: webhookConfig.orderType,
        price: orderRequest.price || orderRequest.stopPrice,
        tradovateSymbol,
        timestamp: new Date(),
      },
    };
  }
}

/**
 * Validate IP address against whitelist
 */
export function validateIpAddress(
  sourceIp: string,
  whitelist: Array<{ ipAddress: string; cidrRange?: string; isActive: boolean }>
): boolean {
  // Known TradingView IP ranges (as of 2024)
  const tradingViewIps = [
    '52.89.214.238',
    '34.212.75.30',
    '54.218.53.128',
    '52.32.178.7',
  ];

  // Check if source IP is from TradingView
  if (tradingViewIps.includes(sourceIp)) {
    return true;
  }

  // Check against user whitelist
  for (const entry of whitelist) {
    if (!entry.isActive) continue;

    if (entry.cidrRange) {
      // Check CIDR range
      if (isIpInCidr(sourceIp, entry.cidrRange)) {
        return true;
      }
    } else if (entry.ipAddress === sourceIp) {
      return true;
    }
  }

  return false;
}

/**
 * Check if an IP is within a CIDR range
 */
function isIpInCidr(ip: string, cidr: string): boolean {
  const [range, bits] = cidr.split('/');
  const mask = ~(2 ** (32 - parseInt(bits, 10)) - 1);
  
  const ipNum = ipToNumber(ip);
  const rangeNum = ipToNumber(range);
  
  return (ipNum & mask) === (rangeNum & mask);
}

/**
 * Convert IP address to number
 */
function ipToNumber(ip: string): number {
  return ip.split('.').reduce((acc, octet) => (acc << 8) + parseInt(octet, 10), 0) >>> 0;
}

/**
 * Generate a unique client order ID
 */
export function generateClientOrderId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  return `TV-${timestamp}-${random}`.toUpperCase();
}
```

## **3. Tradovate API Client (`/server/tradovate/client.ts`)**

This is a reusable client for interacting with the Tradovate API. It handles authentication, order placement, and other trading operations.

```typescript
/**
 * Tradovate API Client
 * 
 * Handles authentication and trading operations for both Demo and Live environments.
 * Requires API credentials (CID and SEC) generated from Tradovate Trader settings.
 */

import axios, { AxiosInstance } from 'axios';

// API Endpoints
const ENDPOINTS = {
  demo: {
    api: 'https://demo.tradovateapi.com/v1',
    ws: 'wss://demo.tradovateapi.com/v1/websocket',
  },
  live: {
    api: 'https://live.tradovateapi.com/v1',
    ws: 'wss://live.tradovateapi.com/v1/websocket',
  },
  marketData: {
    api: 'https://md.tradovateapi.com/v1',
    ws: 'wss://md.tradovateapi.com/v1/websocket',
  },
};

export type Environment = 'demo' | 'live';

export interface TradovateCredentials {
  name: string;           // Tradovate username
  password: string;       // Tradovate API password (NOT login password)
  cid: number;            // Client ID from Tradovate API settings
  sec: string;            // API Secret from Tradovate API settings
  deviceId?: string;      // Optional device ID for session tracking
}

// Internal credentials with app info (used by the client)
interface InternalCredentials {
  name: string;
  password: string;
  appId: string;
  appVersion: string;
  cid: number;
  sec: string;
  deviceId: string;
}

// Default app info (identifies this application)
const APP_INFO = {
  appId: 'TradovateWebhook',
  appVersion: '1.0.0',
};

export interface AccessTokenResponse {
  accessToken: string;
  mdAccessToken: string;
  expirationTime: string;
  userStatus: string;
  userId: number;
  name: string;
  hasLive: boolean;
  outdatedTaC: boolean;
  hasFunded: boolean;
  hasMarketData: boolean;
  outdatedLiquidationPolicy: boolean;
  errorText?: string;
  'p-ticket'?: string; // 2FA ticket
  'p-time'?: number;   // 2FA time
  'p-captcha'?: boolean; // 2FA captcha required
}

export interface TradovateAccount {
  id: number;
  name: string;
  userId: number;
  accountType: string;
  active: boolean;
  clearingHouseId: number;
  riskCategoryId: number;
  autoLiqProfileId: number;
  marginAccountType: string;
  legalStatus: string;
}

export interface PlaceOrderRequest {
  accountSpec?: string;
  accountId: number;
  clOrdId?: string;
  action: 'Buy' | 'Sell';
  symbol: string;
  orderQty: number;
  orderType: 'Market' | 'Limit' | 'Stop' | 'StopLimit' | 'TrailingStop' | 'TrailingStopLimit';
  price?: number;
  stopPrice?: number;
  timeInForce?: 'Day' | 'GTC' | 'IOC' | 'FOK' | 'GTD' | 'OpgLimit' | 'OpgStop';
  isAutomated: boolean;
  text?: string;
}

export interface OrderResponse {
  orderId: number;
  errorText?: string;
}

export interface Position {
  id: number;
  accountId: number;
  contractId: number;
  timestamp: string;
  tradeDate: { year: number; month: number; day: number };
  netPos: number;
  netPrice: number;
  bought: number;
  boughtValue: number;
  sold: number;
  soldValue: number;
  prevPos: number;
  prevPrice: number;
}

export interface CashBalance {
  id: number;
  accountId: number;
  timestamp: string;
  tradeDate: { year: number; month: number; day: number };
  currencyId: number;
  amount: number;
  realizedPnL: number;
  weekRealizedPnL: number;
}

export class TradovateClient {
  private environment: Environment;
  private accessToken: string | null = null;
  private mdAccessToken: string | null = null;
  private tokenExpiry: Date | null = null;
  private client: AxiosInstance;
  private userId: number | null = null;

  constructor(environment: Environment = 'demo') {
    this.environment = environment;
    this.client = axios.create({
      baseURL: ENDPOINTS[environment].api,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    });
  }

  /**
   * Set the environment (demo or live)
   */
  setEnvironment(environment: Environment): void {
    this.environment = environment;
    this.client = axios.create({
      baseURL: ENDPOINTS[environment].api,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    });
  }

  /**
   * Authenticate with Tradovate using credentials and API keys
   * 
   * IMPORTANT: Users must generate API credentials in Tradovate Trader:
   * Settings → API Access → Generate API Key
   * 
   * The password should be the dedicated API password, NOT the regular login password.
   * CID and SEC are provided when generating the API key.
   */
  async authenticate(credentials: TradovateCredentials): Promise<AccessTokenResponse> {
    try {
      // Build internal credentials with app info
      const internalCredentials: InternalCredentials = {
        name: credentials.name,
        password: credentials.password,
        appId: APP_INFO.appId,
        appVersion: APP_INFO.appVersion,
        cid: credentials.cid,
        sec: credentials.sec,
        deviceId: credentials.deviceId || this.generateDeviceId(),
      };

      const response = await this.client.post<AccessTokenResponse>('/auth/accesstokenrequest', internalCredentials);
      
      if (response.data.errorText) {
        throw new Error(response.data.errorText);
      }

      // Check for 2FA requirement
      if (response.data['p-ticket']) {
        return response.data; // Return with p-ticket for 2FA flow
      }

      this.accessToken = response.data.accessToken;
      this.mdAccessToken = response.data.mdAccessToken;
      this.tokenExpiry = new Date(response.data.expirationTime);
      this.userId = response.data.userId;

      // Update client with auth header
      this.client.defaults.headers.common['Authorization'] = `Bearer ${this.accessToken}`;

      return response.data;
    } catch (error: any) {
      if (error.response?.data?.errorText) {
        throw new Error(error.response.data.errorText);
      }
      if (error.response?.data?.['p-ticket']) {
        // 2FA required - return the response for handling
        return error.response.data;
      }
      throw error;
    }
  }

  /**
   * Complete 2FA authentication
   */
  async complete2FA(
    credentials: TradovateCredentials,
    pTicket: string,
    pTime: number,
    captchaCode: string
  ): Promise<AccessTokenResponse> {
    try {
      const response = await this.client.post<AccessTokenResponse>('/auth/accesstokenrequest', {
        name: credentials.name,
        password: credentials.password,
        appId: APP_INFO.appId,
        appVersion: APP_INFO.appVersion,
        cid: credentials.cid,
        sec: credentials.sec,
        deviceId: credentials.deviceId || this.generateDeviceId(),
        'p-ticket': pTicket,
        'p-time': pTime,
        'p-captcha': captchaCode,
      });

      if (response.data.errorText) {
        throw new Error(response.data.errorText);
      }

      this.accessToken = response.data.accessToken;
      this.mdAccessToken = response.data.mdAccessToken;
      this.tokenExpiry = new Date(response.data.expirationTime);
      this.userId = response.data.userId;

      this.client.defaults.headers.common['Authorization'] = `Bearer ${this.accessToken}`;

      return response.data;
    } catch (error: any) {
      if (error.response?.data?.errorText) {
        throw new Error(error.response.data.errorText);
      }
      throw error;
    }
  }

  /**
   * Set access token directly (for stored tokens)
   */
  setAccessToken(accessToken: string, mdAccessToken?: string, expiry?: Date): void {
    this.accessToken = accessToken;
    this.mdAccessToken = mdAccessToken || null;
    this.tokenExpiry = expiry || null;
    this.client.defaults.headers.common['Authorization'] = `Bearer ${this.accessToken}`;
  }

  /**
   * Check if token is expired or about to expire
   */
  isTokenExpired(): boolean {
    if (!this.tokenExpiry) return true;
    // Consider expired if less than 5 minutes remaining
    return new Date() >= new Date(this.tokenExpiry.getTime() - 5 * 60 * 1000);
  }

  /**
   * Get list of accounts
   */
  async getAccounts(): Promise<TradovateAccount[]> {
    this.ensureAuthenticated();
    const response = await this.client.get<TradovateAccount[]>('/account/list');
    return response.data;
  }

  /**
   * Get account by ID
   */
  async getAccount(accountId: number): Promise<TradovateAccount> {
    this.ensureAuthenticated();
    const response = await this.client.get<TradovateAccount>(`/account/item?id=${accountId}`);
    return response.data;
  }

  /**
   * Get positions for an account
   */
  async getPositions(accountId: number): Promise<Position[]> {
    this.ensureAuthenticated();
    const response = await this.client.get<Position[]>(`/position/list?accountId=${accountId}`);
    return response.data;
  }

  /**
   * Get cash balance for an account
   */
  async getCashBalance(accountId: number): Promise<CashBalance[]> {
    this.ensureAuthenticated();
    const response = await this.client.get<CashBalance[]>(`/cashBalance/list?accountId=${accountId}`);
    return response.data;
  }

  /**
   * Place an order
   */
  async placeOrder(order: PlaceOrderRequest): Promise<OrderResponse> {
    this.ensureAuthenticated();
    
    // Ensure isAutomated is set for API orders
    const orderWithAutomated = {
      ...order,
      isAutomated: true,
    };

    try {
      const response = await this.client.post<OrderResponse>('/order/placeorder', orderWithAutomated);
      
      if (response.data.errorText) {
        throw new Error(response.data.errorText);
      }

      return response.data;
    } catch (error: any) {
      if (error.response?.data?.errorText) {
        throw new Error(error.response.data.errorText);
      }
      throw error;
    }
  }

  /**
   * Cancel an order
   */
  async cancelOrder(orderId: number): Promise<{ orderId: number }> {
    this.ensureAuthenticated();
    const response = await this.client.post<{ orderId: number }>('/order/cancelorder', { orderId });
    return response.data;
  }

  /**
   * Modify an order
   */
  async modifyOrder(orderId: number, modifications: Partial<PlaceOrderRequest>): Promise<OrderResponse> {
    this.ensureAuthenticated();
    const response = await this.client.post<OrderResponse>('/order/modifyorder', {
      orderId,
      ...modifications,
    });
    return response.data;
  }

  /**
   * Liquidate position
   */
  async liquidatePosition(accountId: number, contractId: number): Promise<OrderResponse> {
    this.ensureAuthenticated();
    const response = await this.client.post<OrderResponse>('/order/liquidateposition', {
      accountId,
      contractId,
    });
    return response.data;
  }

  /**
   * Get contract by symbol
   */
  async getContract(symbol: string): Promise<any> {
    this.ensureAuthenticated();
    const response = await this.client.get(`/contract/find?name=${symbol}`);
    return response.data;
  }

  /**
   * Search contracts
   */
  async searchContracts(text: string): Promise<any[]> {
    this.ensureAuthenticated();
    const response = await this.client.get(`/contract/suggest?text=${encodeURIComponent(text)}`);
    return response.data;
  }

  /**
   * Get order history
   */
  async getOrderHistory(accountId: number): Promise<any[]> {
    this.ensureAuthenticated();
    const response = await this.client.get(`/order/list?accountId=${accountId}`);
    return response.data;
  }

  /**
   * Get fills
   */
  async getFills(accountId: number): Promise<any[]> {
    this.ensureAuthenticated();
    const response = await this.client.get(`/fill/list?accountId=${accountId}`);
    return response.data;
  }

  /**
   * Ensure the client is authenticated
   */
  private ensureAuthenticated(): void {
    if (!this.accessToken) {
      throw new Error('Not authenticated. Please call authenticate() first.');
    }
    if (this.isTokenExpired()) {
      throw new Error('Access token expired. Please re-authenticate.');
    }
  }

  /**
   * Get current access token
   */
  getAccessToken(): string | null {
    return this.accessToken;
  }

  /**
   * Get market data access token
   */
  getMdAccessToken(): string | null {
    return this.mdAccessToken;
  }

  /**
   * Get token expiry
   */
  getTokenExpiry(): Date | null {
    return this.tokenExpiry;
  }

  /**
   * Get user ID
   */
  getUserId(): number | null {
    return this.userId;
  }

  /**
   * Get WebSocket URL for the current environment
   */
  getWebSocketUrl(): string {
    return ENDPOINTS[this.environment].ws;
  }

  /**
   * Get market data WebSocket URL
   */
  getMdWebSocketUrl(): string {
    return ENDPOINTS.marketData.ws;
  }

  /**
   * Generate a unique device ID for this session
   */
  private generateDeviceId(): string {
    const timestamp = Date.now().toString(36);
    const randomPart = Math.random().toString(36).substring(2, 10);
    return `webhook-${timestamp}-${randomPart}`;
  }
}

/**
 * Create a Tradovate client instance
 */
export function createTradovateClient(environment: Environment = 'demo'): TradovateClient {
  return new TradovateClient(environment);
}
```

This complete code package provides a robust and secure Trade Execution Engine for your Tradovate Webhook Platform. It's ready to be deployed and used by your prop firm users to automate their TradingView strategies.
