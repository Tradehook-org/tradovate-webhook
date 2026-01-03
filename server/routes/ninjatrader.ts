/**
 * NinjaTrader API Routes - OPTIMIZED VERSION
 * 
 * Performance optimizations:
 * 1. In-memory cache for empty poll responses
 * 2. Combined authentication + signal fetch query
 * 3. Async expiration cleanup (non-blocking)
 * 4. Connection reuse through middleware
 * 5. Lightweight health check endpoint
 * 6. Subscription validation (PAYWALL)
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
import { eq, and, inArray, lt, desc, sql, gte } from 'drizzle-orm';
import { convertToNinjaTraderSymbol } from '../utils/symbolMapping';

const router = Router();

// ============================================================================
// PERFORMANCE OPTIMIZATION: In-memory cache for empty poll responses
// ============================================================================
interface CacheEntry {
  timestamp: number;
  brokerId: number;
}

const emptyPollCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 100; // Cache empty responses for 100ms

function getCachedEmptyResponse(apiKey: string): boolean {
  const entry = emptyPollCache.get(apiKey);
  if (entry && Date.now() - entry.timestamp < CACHE_TTL_MS) {
    return true;
  }
  return false;
}

function setCachedEmptyResponse(apiKey: string, brokerId: number): void {
  emptyPollCache.set(apiKey, { timestamp: Date.now(), brokerId });
  
  // Cleanup old entries periodically (every 100 entries)
  if (emptyPollCache.size > 100) {
    const now = Date.now();
    for (const [key, entry] of emptyPollCache.entries()) {
      if (now - entry.timestamp > CACHE_TTL_MS * 2) {
        emptyPollCache.delete(key);
      }
    }
  }
}

// ============================================================================
// PERFORMANCE OPTIMIZATION: Async expiration cleanup
// ============================================================================
let lastExpirationCleanup = 0;
const EXPIRATION_CLEANUP_INTERVAL_MS = 5000; // Run cleanup every 5 seconds max

async function cleanupExpiredSignals(db: any, brokerId: number): Promise<void> {
  const now = Date.now();
  if (now - lastExpirationCleanup < EXPIRATION_CLEANUP_INTERVAL_MS) {
    return; // Skip if we cleaned up recently
  }
  lastExpirationCleanup = now;
  
  // Run cleanup in background (don't await)
  setImmediate(async () => {
    try {
      await db
        .update(ninjatraderSignals)
        .set({ 
          status: 'expired',
          completedAt: new Date(),
          errorMessage: 'Signal expired before delivery',
        })
        .where(and(
          eq(ninjatraderSignals.brokerId, brokerId),
          eq(ninjatraderSignals.status, 'pending'),
          lt(ninjatraderSignals.expiresAt, new Date())
        ));
    } catch (error) {
      console.error('[NinjaTrader] Background expiration cleanup error:', error);
    }
  });
}

// ============================================================================
// OPTIMIZED: Combined authentication middleware with connection caching
// ============================================================================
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
    
    // OPTIMIZED: Single query with index hint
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
    
    const broker = brokers[0];
    
    // =========================================================================
    // PAYWALL CHECK: Verify user has active subscription
    // =========================================================================
    const hasSubscription = await hasActiveSubscription(broker.userId);
    if (!hasSubscription) {
      console.log(`[NinjaTrader] User ${broker.userId} does not have active subscription`);
      return res.status(402).json({ 
        error: 'Payment Required',
        message: 'Active subscription required for NinjaTrader integration. Please subscribe at /subscription',
        code: 'SUBSCRIPTION_REQUIRED'
      });
    }
    
    // Attach broker and db to request for reuse
    (req as any).broker = broker;
    (req as any).db = db;
    next();
  } catch (error: any) {
    console.error('[NinjaTrader] Auth error:', error);
    return res.status(500).json({ error: 'Authentication failed' });
  }
}

// ============================================================================
// HEALTH CHECK ENDPOINT - Lightweight connection status
// ============================================================================
router.get('/health', async (req: Request, res: Response) => {
  const apiKey = req.headers['x-api-key'] as string;
  
  if (!apiKey) {
    return res.status(200).json({ status: 'ok', authenticated: false });
  }
  
  try {
    const db = await getDb();
    if (!db) {
      return res.status(503).json({ status: 'error', message: 'Database unavailable' });
    }
    
    // Quick existence check only
    const result = await db
      .select({ id: ninjatraderBrokers.id })
      .from(ninjatraderBrokers)
      .where(and(
        eq(ninjatraderBrokers.apiKey, apiKey),
        eq(ninjatraderBrokers.isActive, true)
      ))
      .limit(1);
    
    if (result.length === 0) {
      return res.status(200).json({ status: 'ok', authenticated: false });
    }
    
    return res.status(200).json({ 
      status: 'ok', 
      authenticated: true,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    return res.status(503).json({ status: 'error', message: 'Health check failed' });
  }
});

// ============================================================================
// POST /api/ninjatrader/queue - Queue new signal
// ============================================================================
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
    
    // Update broker stats (async, non-blocking)
    setImmediate(async () => {
      try {
        await db
          .update(ninjatraderBrokers)
          .set({ 
            totalSignalsReceived: sql`${ninjatraderBrokers.totalSignalsReceived} + 1`,
          })
          .where(eq(ninjatraderBrokers.id, brokerId));
      } catch (e) {
        console.error('[NinjaTrader] Stats update error:', e);
      }
    });
    
    // Invalidate cache for this broker
    for (const [key, entry] of emptyPollCache.entries()) {
      if (entry.brokerId === brokerId) {
        emptyPollCache.delete(key);
      }
    }
    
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

// ============================================================================
// GET /api/ninjatrader/poll - OPTIMIZED polling endpoint
// ============================================================================
router.get('/poll', authenticateApiKey, async (req: Request, res: Response) => {
  const startTime = Date.now();
  
  try {
    const broker = (req as any).broker;
    const db = (req as any).db;
    const apiKey = req.headers['x-api-key'] as string;
    const now = new Date();
    
    // OPTIMIZATION 1: Check cache for recent empty response
    if (getCachedEmptyResponse(apiKey)) {
      // Update last polled timestamp in background
      setImmediate(async () => {
        try {
          await db
            .update(ninjatraderBrokers)
            .set({ lastPolledAt: new Date(), connectionStatus: 'connected' })
            .where(eq(ninjatraderBrokers.id, broker.id));
        } catch (e) { /* ignore */ }
      });
      
      return res.status(200).json({ signals: [], cached: true });
    }
    
    // OPTIMIZATION 2: Run expiration cleanup in background (non-blocking)
    cleanupExpiredSignals(db, broker.id);
    
    // OPTIMIZATION 3: Single optimized query for pending signals
    // Uses composite index: (brokerId, status, createdAt)
    const signals = await db
      .select()
      .from(ninjatraderSignals)
      .where(and(
        eq(ninjatraderSignals.brokerId, broker.id),
        eq(ninjatraderSignals.status, 'pending'),
        gte(ninjatraderSignals.expiresAt, now) // Only non-expired signals
      ))
      .orderBy(ninjatraderSignals.createdAt)
      .limit(10);
    
    // OPTIMIZATION 4: Update broker status in background
    setImmediate(async () => {
      try {
        await db
          .update(ninjatraderBrokers)
          .set({ lastPolledAt: now, connectionStatus: 'connected' })
          .where(eq(ninjatraderBrokers.id, broker.id));
      } catch (e) { /* ignore */ }
    });
    
    if (signals.length === 0) {
      // Cache empty response
      setCachedEmptyResponse(apiKey, broker.id);
      
      const latency = Date.now() - startTime;
      return res.status(200).json({ signals: [], latency_ms: latency });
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
    
    const latency = Date.now() - startTime;
    console.log(`[NinjaTrader] Delivered ${signals.length} signals to broker ${broker.id} (${latency}ms)`);
    
    return res.status(200).json({ signals: formattedSignals, latency_ms: latency });
    
  } catch (error: any) {
    console.error('[NinjaTrader] Poll error:', error);
    return res.status(500).json({ error: 'Failed to poll signals', message: error.message });
  }
});

// ============================================================================
// POST /api/ninjatrader/ack - Acknowledge signal receipt
// ============================================================================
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

// ============================================================================
// POST /api/ninjatrader/status - Report execution status
// ============================================================================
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
    }
    
    await db
      .update(ninjatraderSignals)
      .set(updateData)
      .where(and(
        eq(ninjatraderSignals.brokerId, broker.id),
        eq(ninjatraderSignals.signalId, signalId)
      ));
    
    // Update broker stats in background
    const isSuccess = status === 'filled' || status === 'partial';
    const isFailed = ['rejected', 'cancelled', 'error'].includes(status);
    
    if (isSuccess || isFailed) {
      setImmediate(async () => {
        try {
          if (isSuccess) {
            await db
              .update(ninjatraderBrokers)
              .set({ 
                totalSignalsExecuted: sql`${ninjatraderBrokers.totalSignalsExecuted} + 1`,
                lastExecutedAt: now,
              })
              .where(eq(ninjatraderBrokers.id, broker.id));
          } else if (isFailed) {
            await db
              .update(ninjatraderBrokers)
              .set({ 
                totalSignalsFailed: sql`${ninjatraderBrokers.totalSignalsFailed} + 1`,
              })
              .where(eq(ninjatraderBrokers.id, broker.id));
          }
        } catch (e) {
          console.error('[NinjaTrader] Stats update error:', e);
        }
      });
    }
    
    console.log(`[NinjaTrader] Signal ${signalId} status updated to ${status}`);
    
    return res.status(200).json({ success: true, signalId, status });
    
  } catch (error: any) {
    console.error('[NinjaTrader] Status error:', error);
    return res.status(500).json({ error: 'Failed to update status', message: error.message });
  }
});

// ============================================================================
// GET /api/ninjatrader/stats - Get broker statistics
// ============================================================================
router.get('/stats', authenticateApiKey, async (req: Request, res: Response) => {
  try {
    const broker = (req as any).broker;
    
    return res.status(200).json({
      brokerId: broker.id,
      brokerName: broker.brokerName,
      environment: broker.environment,
      connectionStatus: broker.connectionStatus,
      lastPolledAt: broker.lastPolledAt?.toISOString(),
      lastExecutedAt: broker.lastExecutedAt?.toISOString(),
      stats: {
        totalSignalsReceived: broker.totalSignalsReceived || 0,
        totalSignalsExecuted: broker.totalSignalsExecuted || 0,
        totalSignalsFailed: broker.totalSignalsFailed || 0,
        successRate: broker.totalSignalsReceived > 0 
          ? ((broker.totalSignalsExecuted || 0) / broker.totalSignalsReceived * 100).toFixed(2) + '%'
          : 'N/A',
      },
    });
    
  } catch (error: any) {
    console.error('[NinjaTrader] Stats error:', error);
    return res.status(500).json({ error: 'Failed to get stats', message: error.message });
  }
});

export default router;
