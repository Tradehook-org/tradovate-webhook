/**
 * NinjaTrader API Routes
 * 
 * Provides endpoints for NinjaTrader signal queue management:
 * - POST /api/ninjatrader/queue - Queue new signals (from webhooks)
 * - GET /api/ninjatrader/poll - NinjaScript polls for pending signals
 * - POST /api/ninjatrader/ack - Acknowledge signal delivery/execution
 * - POST /api/ninjatrader/status - Report fill status
 */

import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db';
import { 
  ninjatraderSignals, 
  ninjatraderBrokers, 
  ninjatraderWebhooks,
  auditLogs 
} from '../../drizzle/schema';
import { eq, and, inArray, lt, desc, sql } from 'drizzle-orm';
import { convertToNinjaTraderSymbol } from '../utils/symbolMapping';

const router = Router();

/**
 * Middleware to authenticate NinjaTrader API requests
 */
async function authenticateApiKey(req: Request, res: Response, next: Function) {
  const apiKey = req.headers['x-api-key'] as string;
  
  if (!apiKey) {
    return res.status(401).json({ error: 'API key required' });
  }
  
  try {
    const db = await getDb();
    if (!db) {
      return res.status(500).json({ error: 'Database not available' });
    }
    
    const brokers = await db
      .select()
      .from(ninjatraderBrokers)
      .where(and(
        eq(ninjatraderBrokers.apiKey, apiKey),
        eq(ninjatraderBrokers.isActive, true)
      ))
      .limit(1);
    
    if (!brokers || brokers.length === 0) {
      return res.status(401).json({ error: 'Invalid API key' });
    }
    
    // Attach broker to request
    (req as any).broker = brokers[0];
    (req as any).db = db;
    next();
  } catch (error: any) {
    console.error('[NinjaTrader] Auth error:', error);
    return res.status(500).json({ error: 'Authentication failed' });
  }
}

/**
 * POST /api/ninjatrader/queue
 * Queue a new signal for NinjaTrader execution
 * Called internally when a webhook targets a NinjaTrader broker
 */
router.post('/queue', async (req: Request, res: Response) => {
  try {
    const db = await getDb();
    if (!db) {
      return res.status(500).json({ error: 'Database not available' });
    }
    
    const {
      userId,
      brokerId,
      webhookId,
      action,
      symbol,
      quantity,
      orderType,
      limitPrice,
      stopPrice,
      rawPayload,
      alertPrice,
      alertTime,
    } = req.body;
    
    // Validate required fields
    if (!userId || !brokerId || !action || !symbol) {
      return res.status(400).json({ error: 'Missing required fields: userId, brokerId, action, symbol' });
    }
    
    // Get broker settings for expiration
    const brokers = await db
      .select()
      .from(ninjatraderBrokers)
      .where(eq(ninjatraderBrokers.id, brokerId))
      .limit(1);
    
    if (!brokers || brokers.length === 0) {
      return res.status(404).json({ error: 'NinjaTrader broker not found' });
    }
    
    const broker = brokers[0];
    
    // Convert TradingView symbol to NinjaTrader format
    const ninjatraderSymbol = convertToNinjaTraderSymbol(symbol);
    
    // Calculate expiration time
    const expiresAt = new Date(Date.now() + (broker.maxSignalAgeSeconds || 30) * 1000);
    
    // Create signal
    const signalId = uuidv4();
    
    await db.insert(ninjatraderSignals).values({
      userId,
      brokerId,
      webhookId,
      signalId,
      action,
      symbol,
      ninjatraderSymbol,
      quantity: quantity || 1,
      orderType: orderType || 'market',
      limitPrice: limitPrice ? String(limitPrice) : null,
      stopPrice: stopPrice ? String(stopPrice) : null,
      rawPayload: rawPayload ? JSON.stringify(rawPayload) : null,
      alertPrice: alertPrice ? String(alertPrice) : null,
      alertTime,
      status: 'pending',
      expiresAt,
    });
    
    // Update broker stats
    await db
      .update(ninjatraderBrokers)
      .set({ 
        totalSignalsReceived: sql`${ninjatraderBrokers.totalSignalsReceived} + 1`,
      })
      .where(eq(ninjatraderBrokers.id, brokerId));
    
    console.log(`[NinjaTrader] Signal queued: ${signalId} - ${action} ${quantity} ${symbol} -> ${ninjatraderSymbol}`);
    
    return res.status(201).json({
      success: true,
      signalId,
      ninjatraderSymbol,
      expiresAt: expiresAt.toISOString(),
    });
    
  } catch (error: any) {
    console.error('[NinjaTrader] Queue error:', error);
    return res.status(500).json({ error: 'Failed to queue signal', message: error.message });
  }
});

/**
 * GET /api/ninjatrader/poll
 * NinjaScript polls this endpoint for pending signals
 * Requires X-API-Key header
 */
router.get('/poll', authenticateApiKey, async (req: Request, res: Response) => {
  try {
    const broker = (req as any).broker;
    const db = (req as any).db;
    const now = new Date();
    
    // Update last polled timestamp
    await db
      .update(ninjatraderBrokers)
      .set({ 
        lastPolledAt: now,
        connectionStatus: 'connected',
      })
      .where(eq(ninjatraderBrokers.id, broker.id));
    
    // Expire old signals
    await db
      .update(ninjatraderSignals)
      .set({ 
        status: 'expired',
        completedAt: now,
        errorMessage: 'Signal expired before delivery',
      })
      .where(and(
        eq(ninjatraderSignals.brokerId, broker.id),
        eq(ninjatraderSignals.status, 'pending'),
        lt(ninjatraderSignals.expiresAt, now)
      ));
    
    // Get pending signals for this broker
    const signals = await db
      .select()
      .from(ninjatraderSignals)
      .where(and(
        eq(ninjatraderSignals.brokerId, broker.id),
        eq(ninjatraderSignals.status, 'pending')
      ))
      .orderBy(ninjatraderSignals.createdAt)
      .limit(10); // Batch up to 10 signals
    
    if (signals.length === 0) {
      return res.status(200).json({ signals: [] });
    }
    
    // Mark signals as delivered
    const signalIds = signals.map((s: any) => s.id);
    await db
      .update(ninjatraderSignals)
      .set({ 
        status: 'delivered',
        deliveredAt: now,
      })
      .where(inArray(ninjatraderSignals.id, signalIds));
    
    // Format signals for NinjaTrader
    const formattedSignals = signals.map((s: any) => ({
      signalId: s.signalId,
      action: s.action,
      symbol: s.ninjatraderSymbol || s.symbol,
      quantity: s.quantity,
      orderType: s.orderType,
      limitPrice: s.limitPrice ? parseFloat(s.limitPrice) : null,
      stopPrice: s.stopPrice ? parseFloat(s.stopPrice) : null,
      createdAt: s.createdAt?.toISOString(),
      expiresAt: s.expiresAt?.toISOString(),
    }));
    
    console.log(`[NinjaTrader] Delivered ${signals.length} signals to broker ${broker.id}`);
    
    return res.status(200).json({ signals: formattedSignals });
    
  } catch (error: any) {
    console.error('[NinjaTrader] Poll error:', error);
    return res.status(500).json({ error: 'Failed to poll signals', message: error.message });
  }
});

/**
 * POST /api/ninjatrader/ack
 * NinjaScript acknowledges receipt of signals
 * Requires X-API-Key header
 */
router.post('/ack', authenticateApiKey, async (req: Request, res: Response) => {
  try {
    const broker = (req as any).broker;
    const db = (req as any).db;
    const { signalIds } = req.body;
    
    if (!signalIds || !Array.isArray(signalIds)) {
      return res.status(400).json({ error: 'signalIds array required' });
    }
    
    const now = new Date();
    
    // Update signals to acknowledged
    await db
      .update(ninjatraderSignals)
      .set({ 
        status: 'acknowledged',
        acknowledgedAt: now,
      })
      .where(and(
        eq(ninjatraderSignals.brokerId, broker.id),
        inArray(ninjatraderSignals.signalId, signalIds)
      ));
    
    console.log(`[NinjaTrader] Acknowledged ${signalIds.length} signals from broker ${broker.id}`);
    
    return res.status(200).json({ success: true, acknowledged: signalIds.length });
    
  } catch (error: any) {
    console.error('[NinjaTrader] Ack error:', error);
    return res.status(500).json({ error: 'Failed to acknowledge signals', message: error.message });
  }
});

/**
 * POST /api/ninjatrader/status
 * NinjaScript reports execution status
 * Requires X-API-Key header
 */
router.post('/status', authenticateApiKey, async (req: Request, res: Response) => {
  try {
    const broker = (req as any).broker;
    const db = (req as any).db;
    const { signalId, status, orderId, filledQuantity, filledPrice, errorMessage } = req.body;
    
    if (!signalId || !status) {
      return res.status(400).json({ error: 'signalId and status required' });
    }
    
    // Validate status
    const validStatuses = ['executing', 'filled', 'partial', 'rejected', 'cancelled', 'error'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }
    
    const now = new Date();
    
    // Get the signal
    const signals = await db
      .select()
      .from(ninjatraderSignals)
      .where(and(
        eq(ninjatraderSignals.brokerId, broker.id),
        eq(ninjatraderSignals.signalId, signalId)
      ))
      .limit(1);
    
    if (!signals || signals.length === 0) {
      return res.status(404).json({ error: 'Signal not found' });
    }
    
    const signal = signals[0];
    
    // Update signal status
    const updateData: any = {
      status,
      ninjatraderOrderId: orderId || null,
    };
    
    if (filledQuantity !== undefined) {
      updateData.filledQuantity = filledQuantity;
    }
    
    if (filledPrice !== undefined) {
      updateData.filledPrice = String(filledPrice);
    }
    
    if (errorMessage) {
      updateData.errorMessage = errorMessage;
    }
    
    // Set completion time for terminal statuses
    if (['filled', 'rejected', 'cancelled', 'error'].includes(status)) {
      updateData.completedAt = now;
      updateData.executionTime = now;
      
      // Update broker stats
      const isSuccess = status === 'filled' || status === 'partial';
      if (isSuccess) {
        await db
          .update(ninjatraderBrokers)
          .set({ 
            totalSignalsExecuted: sql`${ninjatraderBrokers.totalSignalsExecuted} + 1`,
            lastExecutedAt: now,
          })
          .where(eq(ninjatraderBrokers.id, broker.id));
      } else {
        await db
          .update(ninjatraderBrokers)
          .set({ 
            totalSignalsFailed: sql`${ninjatraderBrokers.totalSignalsFailed} + 1`,
            lastExecutedAt: now,
          })
          .where(eq(ninjatraderBrokers.id, broker.id));
      }
      
      // Update webhook stats if applicable
      if (signal.webhookId) {
        if (isSuccess) {
          await db
            .update(ninjatraderWebhooks)
            .set({ 
              successfulExecutions: sql`${ninjatraderWebhooks.successfulExecutions} + 1`,
              lastExecutedAt: now,
            })
            .where(eq(ninjatraderWebhooks.id, signal.webhookId));
        } else {
          await db
            .update(ninjatraderWebhooks)
            .set({ 
              failedExecutions: sql`${ninjatraderWebhooks.failedExecutions} + 1`,
              lastExecutedAt: now,
            })
            .where(eq(ninjatraderWebhooks.id, signal.webhookId));
        }
      }
      
      // Create audit log
      await db.insert(auditLogs).values({
        userId: signal.userId,
        eventType: isSuccess ? 'trade_placed' : 'trade_failed',
        description: isSuccess 
          ? `NinjaTrader trade executed: ${signal.action} ${filledQuantity || signal.quantity} ${signal.ninjatraderSymbol}`
          : `NinjaTrader trade failed: ${errorMessage || status}`,
        metadata: JSON.stringify({
          signalId,
          brokerId: broker.id,
          orderId,
          filledQuantity,
          filledPrice,
          status,
        }),
        ipAddress: req.ip,
      });
    }
    
    await db
      .update(ninjatraderSignals)
      .set(updateData)
      .where(eq(ninjatraderSignals.signalId, signalId));
    
    console.log(`[NinjaTrader] Signal ${signalId} status updated to ${status}`);
    
    return res.status(200).json({ success: true, signalId, status });
    
  } catch (error: any) {
    console.error('[NinjaTrader] Status error:', error);
    return res.status(500).json({ error: 'Failed to update status', message: error.message });
  }
});

/**
 * GET /api/ninjatrader/signals
 * Get signal history for a broker (authenticated)
 */
router.get('/signals', authenticateApiKey, async (req: Request, res: Response) => {
  try {
    const broker = (req as any).broker;
    const db = (req as any).db;
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
    const status = req.query.status as string;
    
    let whereClause = eq(ninjatraderSignals.brokerId, broker.id);
    
    if (status) {
      whereClause = and(
        eq(ninjatraderSignals.brokerId, broker.id),
        eq(ninjatraderSignals.status, status as any)
      ) as any;
    }
    
    const signals = await db
      .select()
      .from(ninjatraderSignals)
      .where(whereClause)
      .orderBy(desc(ninjatraderSignals.createdAt))
      .limit(limit);
    
    return res.status(200).json({ signals });
    
  } catch (error: any) {
    console.error('[NinjaTrader] Signals error:', error);
    return res.status(500).json({ error: 'Failed to get signals', message: error.message });
  }
});

/**
 * GET /api/ninjatrader/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  return res.status(200).json({
    status: 'ok',
    service: 'ninjatrader-api',
    timestamp: new Date().toISOString(),
  });
});

export default router;
