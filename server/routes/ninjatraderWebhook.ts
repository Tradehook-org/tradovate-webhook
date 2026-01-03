/**
 * NinjaTrader Webhook Handler
 * 
 * Handles incoming TradingView alerts and queues them for NinjaTrader execution.
 * This is the entry point for signals that will be routed to NinjaTrader.
 * 
 * PAYWALL: Requires active subscription to accept signals.
 */

import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb, hasActiveSubscription } from '../db';
import { 
  ninjatraderSignals, 
  ninjatraderBrokers, 
  ninjatraderWebhooks,
  auditLogs 
} from '../../drizzle/schema';
import { eq, sql } from 'drizzle-orm';
import { convertToNinjaTraderSymbol } from '../utils/symbolMapping';
import { parseTradingViewAlert } from '../webhook/parser';

const router = Router();

/**
 * POST /api/ninjatrader/webhook/:token
 * Handle incoming TradingView alerts for NinjaTrader execution
 */
router.post('/webhook/:token', async (req: Request, res: Response) => {
  const { token } = req.params;
  const sourceIp = req.ip || req.headers['x-forwarded-for'] as string || 'unknown';

  console.log(`[NinjaTrader Webhook] Received request for token: ${token?.substring(0, 8)}... from IP: ${sourceIp}`);

  try {
    const db = await getDb();
    if (!db) {
      return res.status(500).json({ error: 'Database not available' });
    }

    // 1. Find the webhook by token
    const webhooks = await db
      .select()
      .from(ninjatraderWebhooks)
      .where(eq(ninjatraderWebhooks.webhookToken, token))
      .limit(1);

    if (!webhooks || webhooks.length === 0) {
      console.log(`[NinjaTrader Webhook] Token not found: ${token?.substring(0, 8)}...`);
      return res.status(404).json({ error: 'Webhook not found' });
    }

    const webhook = webhooks[0];

    if (!webhook.isActive) {
      console.log(`[NinjaTrader Webhook] Webhook is inactive: ${webhook.id}`);
      return res.status(403).json({ error: 'Webhook is disabled' });
    }

    // 2. Get the broker
    const brokers = await db
      .select()
      .from(ninjatraderBrokers)
      .where(eq(ninjatraderBrokers.id, webhook.brokerId))
      .limit(1);

    if (!brokers || brokers.length === 0) {
      console.log(`[NinjaTrader Webhook] Broker not found: ${webhook.brokerId}`);
      return res.status(404).json({ error: 'NinjaTrader broker not found' });
    }

    const broker = brokers[0];

    if (!broker.isActive) {
      console.log(`[NinjaTrader Webhook] Broker is inactive: ${broker.id}`);
      return res.status(403).json({ error: 'NinjaTrader broker is disabled' });
    }

    // =========================================================================
    // 2.5 PAYWALL CHECK: Verify user has active subscription
    // =========================================================================
    const hasSubscription = await hasActiveSubscription(webhook.userId);
    if (!hasSubscription) {
      console.log(`[NinjaTrader Webhook] User ${webhook.userId} does not have active subscription`);
      
      await db.insert(auditLogs).values({
        userId: webhook.userId,
        eventType: 'webhook_blocked',
        description: `NinjaTrader webhook blocked: subscription required`,
        metadata: JSON.stringify({
          webhookId: webhook.id,
          brokerId: broker.id,
          reason: 'subscription_required',
        }),
        ipAddress: sourceIp,
      });
      
      return res.status(402).json({ 
        error: 'Payment Required',
        message: 'Active subscription required to receive trading signals. Please subscribe at /subscription',
        code: 'SUBSCRIPTION_REQUIRED'
      });
    }

    // 3. Parse the TradingView alert
    let alert;
    try {
      alert = parseTradingViewAlert(req.body);
      console.log(`[NinjaTrader Webhook] Parsed alert:`, alert);
    } catch (parseError: any) {
      console.log(`[NinjaTrader Webhook] Failed to parse alert:`, parseError.message);
      return res.status(400).json({ error: parseError.message });
    }

    // 4. Determine symbol
    const symbol = webhook.symbolOverride || alert.ticker;
    const ninjatraderSymbol = convertToNinjaTraderSymbol(symbol);

    // 5. Determine quantity
    let quantity = webhook.defaultQuantity || 1;
    if (webhook.useAlertQuantity && alert.quantity) {
      quantity = typeof alert.quantity === 'number' ? alert.quantity : parseInt(String(alert.quantity));
    }
    if (webhook.maxQuantity) {
      quantity = Math.min(quantity, webhook.maxQuantity);
    }

    // 6. Determine action
    let action: 'buy' | 'sell' | 'close' | 'cancel' = 'buy';
    if (alert.action === 'sell' || alert.sentiment === 'short') {
      action = 'sell';
    } else if (alert.action === 'buy' || alert.sentiment === 'long') {
      action = 'buy';
    } else if (alert.sentiment === 'flat' || alert.action === 'close') {
      action = 'close';
    }

    // 7. Calculate expiration time
    const expiresAt = new Date(Date.now() + (broker.maxSignalAgeSeconds || 30) * 1000);

    // 8. Create signal
    const signalId = uuidv4();

    await db.insert(ninjatraderSignals).values({
      userId: webhook.userId,
      brokerId: broker.id,
      webhookId: webhook.id,
      signalId,
      action,
      symbol,
      ninjatraderSymbol,
      quantity,
      orderType: webhook.orderType || 'market',
      limitPrice: null,
      stopPrice: null,
      rawPayload: JSON.stringify(req.body),
      alertPrice: alert.price ? String(alert.price) : null,
      alertTime: alert.time || null,
      status: 'pending',
      expiresAt,
    });

    // 9. Update broker stats
    await db
      .update(ninjatraderBrokers)
      .set({ 
        totalSignalsReceived: sql`${ninjatraderBrokers.totalSignalsReceived} + 1`,
      })
      .where(eq(ninjatraderBrokers.id, broker.id));

    // 10. Update webhook stats
    await db
      .update(ninjatraderWebhooks)
      .set({ 
        totalExecutions: sql`${ninjatraderWebhooks.totalExecutions} + 1`,
      })
      .where(eq(ninjatraderWebhooks.id, webhook.id));

    // 11. Create audit log
    await db.insert(auditLogs).values({
      userId: webhook.userId,
      eventType: 'webhook_executed',
      description: `NinjaTrader signal queued: ${action} ${quantity} ${ninjatraderSymbol}`,
      metadata: JSON.stringify({
        signalId,
        webhookId: webhook.id,
        brokerId: broker.id,
        action,
        symbol,
        ninjatraderSymbol,
        quantity,
      }),
      ipAddress: sourceIp,
    });

    console.log(`[NinjaTrader Webhook] Signal queued: ${signalId} - ${action} ${quantity} ${symbol} -> ${ninjatraderSymbol}`);

    return res.status(201).json({
      success: true,
      signalId,
      action,
      symbol: ninjatraderSymbol,
      quantity,
      expiresAt: expiresAt.toISOString(),
      message: 'Signal queued for NinjaTrader execution',
    });

  } catch (error: any) {
    console.error(`[NinjaTrader Webhook] Unexpected error:`, error);
    return res.status(500).json({
      error: 'Internal server error',
      message: error.message,
    });
  }
});

export default router;
