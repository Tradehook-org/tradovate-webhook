/**
 * NinjaTrader tRPC Router
 * 
 * Provides tRPC procedures for managing NinjaTrader broker connections and webhooks.
 */

import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { v4 as uuidv4 } from 'uuid';
import { protectedProcedure, router } from "./_core/trpc";
import { getDb } from "./db";
import { 
  ninjatraderBrokers, 
  ninjatraderWebhooks, 
  ninjatraderSignals,
  auditLogs 
} from "../drizzle/schema";
import { eq, and, desc } from "drizzle-orm";
import crypto from 'crypto';

/**
 * Generate a secure API key for NinjaTrader polling
 */
function generateApiKey(): string {
  return `nth_${crypto.randomBytes(32).toString('hex')}`;
}

/**
 * Hash an API key for secure storage comparison
 */
function hashApiKey(apiKey: string): string {
  return crypto.createHash('sha256').update(apiKey).digest('hex');
}

// ==================== NinjaTrader Broker Router ====================
export const ninjatraderBrokerRouter = router({
  // List user's NinjaTrader broker connections
  list: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });
    
    const brokers = await db
      .select()
      .from(ninjatraderBrokers)
      .where(eq(ninjatraderBrokers.userId, ctx.user.id))
      .orderBy(desc(ninjatraderBrokers.createdAt));
    
    return brokers;
  }),

  // Get a single broker by ID
  get: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });
      
      const brokers = await db
        .select()
        .from(ninjatraderBrokers)
        .where(and(
          eq(ninjatraderBrokers.id, input.id),
          eq(ninjatraderBrokers.userId, ctx.user.id)
        ))
        .limit(1);
      
      if (!brokers || brokers.length === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "NinjaTrader broker not found",
        });
      }
      
      return brokers[0];
    }),

  // Create a new NinjaTrader broker connection
  create: protectedProcedure
    .input(z.object({
      brokerName: z.string().min(1).max(128),
      accountName: z.string().max(128).optional(),
      environment: z.enum(["demo", "live"]).default("demo"),
      pollingIntervalMs: z.number().min(100).max(5000).default(500),
      maxSignalAgeSeconds: z.number().min(5).max(120).default(30),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });
      
      // Generate API key
      const apiKey = generateApiKey();
      const apiKeyHash = hashApiKey(apiKey);
      
      // Insert broker
      const result = await db
        .insert(ninjatraderBrokers)
        .values({
          userId: ctx.user.id,
          brokerName: input.brokerName,
          accountName: input.accountName || null,
          apiKey,
          apiKeyHash,
          environment: input.environment,
          pollingIntervalMs: input.pollingIntervalMs,
          maxSignalAgeSeconds: input.maxSignalAgeSeconds,
          isActive: true,
          connectionStatus: "disconnected",
          totalSignalsReceived: 0,
          totalSignalsExecuted: 0,
          totalSignalsFailed: 0,
        });
      
      // Create audit log
      await db.insert(auditLogs).values({
        userId: ctx.user.id,
        eventType: "account_connected",
        description: `NinjaTrader broker created: ${input.brokerName}`,
        metadata: JSON.stringify({
          brokerName: input.brokerName,
          environment: input.environment,
        }),
        ipAddress: ctx.req.ip,
      });
      
      return {
        apiKey, // Return the API key only on creation
        brokerName: input.brokerName,
        environment: input.environment,
      };
    }),

  // Update a NinjaTrader broker connection
  update: protectedProcedure
    .input(z.object({
      id: z.number(),
      brokerName: z.string().min(1).max(128).optional(),
      accountName: z.string().max(128).optional(),
      environment: z.enum(["demo", "live"]).optional(),
      pollingIntervalMs: z.number().min(100).max(5000).optional(),
      maxSignalAgeSeconds: z.number().min(5).max(120).optional(),
      isActive: z.boolean().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });
      
      // Verify ownership
      const brokers = await db
        .select()
        .from(ninjatraderBrokers)
        .where(and(
          eq(ninjatraderBrokers.id, input.id),
          eq(ninjatraderBrokers.userId, ctx.user.id)
        ))
        .limit(1);
      
      if (!brokers || brokers.length === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "NinjaTrader broker not found",
        });
      }
      
      // Build update object
      const updateData: any = {};
      if (input.brokerName !== undefined) updateData.brokerName = input.brokerName;
      if (input.accountName !== undefined) updateData.accountName = input.accountName;
      if (input.environment !== undefined) updateData.environment = input.environment;
      if (input.pollingIntervalMs !== undefined) updateData.pollingIntervalMs = input.pollingIntervalMs;
      if (input.maxSignalAgeSeconds !== undefined) updateData.maxSignalAgeSeconds = input.maxSignalAgeSeconds;
      if (input.isActive !== undefined) updateData.isActive = input.isActive;
      
      await db
        .update(ninjatraderBrokers)
        .set(updateData)
        .where(eq(ninjatraderBrokers.id, input.id));
      
      return { success: true };
    }),

  // Delete a NinjaTrader broker connection
  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });
      
      // Verify ownership
      const brokers = await db
        .select()
        .from(ninjatraderBrokers)
        .where(and(
          eq(ninjatraderBrokers.id, input.id),
          eq(ninjatraderBrokers.userId, ctx.user.id)
        ))
        .limit(1);
      
      if (!brokers || brokers.length === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "NinjaTrader broker not found",
        });
      }
      
      const broker = brokers[0];
      
      // Delete associated webhooks first
      await db
        .delete(ninjatraderWebhooks)
        .where(eq(ninjatraderWebhooks.brokerId, input.id));
      
      // Delete associated signals
      await db
        .delete(ninjatraderSignals)
        .where(eq(ninjatraderSignals.brokerId, input.id));
      
      // Delete broker
      await db
        .delete(ninjatraderBrokers)
        .where(eq(ninjatraderBrokers.id, input.id));
      
      // Create audit log
      await db.insert(auditLogs).values({
        userId: ctx.user.id,
        eventType: "account_disconnected",
        description: `NinjaTrader broker deleted: ${broker.brokerName}`,
        metadata: JSON.stringify({
          brokerId: input.id,
          brokerName: broker.brokerName,
        }),
        ipAddress: ctx.req.ip,
      });
      
      return { success: true };
    }),

  // Regenerate API key
  regenerateApiKey: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });
      
      // Verify ownership
      const brokers = await db
        .select()
        .from(ninjatraderBrokers)
        .where(and(
          eq(ninjatraderBrokers.id, input.id),
          eq(ninjatraderBrokers.userId, ctx.user.id)
        ))
        .limit(1);
      
      if (!brokers || brokers.length === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "NinjaTrader broker not found",
        });
      }
      
      // Generate new API key
      const apiKey = generateApiKey();
      const apiKeyHash = hashApiKey(apiKey);
      
      await db
        .update(ninjatraderBrokers)
        .set({ apiKey, apiKeyHash })
        .where(eq(ninjatraderBrokers.id, input.id));
      
      return { apiKey };
    }),
});

// ==================== NinjaTrader Webhook Router ====================
export const ninjatraderWebhookRouter = router({
  // List user's NinjaTrader webhooks
  list: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });
    
    const webhooks = await db
      .select()
      .from(ninjatraderWebhooks)
      .where(eq(ninjatraderWebhooks.userId, ctx.user.id))
      .orderBy(desc(ninjatraderWebhooks.createdAt));
    
    return webhooks;
  }),

  // Create a new NinjaTrader webhook
  create: protectedProcedure
    .input(z.object({
      brokerId: z.number(),
      strategyName: z.string().min(1).max(128),
      strategyDescription: z.string().max(500).optional(),
      symbolOverride: z.string().max(32).optional(),
      defaultQuantity: z.number().min(1).max(100).default(1),
      useAlertQuantity: z.boolean().default(true),
      maxQuantity: z.number().min(1).max(100).optional(),
      orderType: z.enum(["market", "limit", "stop", "stop_limit"]).default("market"),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });
      
      // Verify broker ownership
      const brokers = await db
        .select()
        .from(ninjatraderBrokers)
        .where(and(
          eq(ninjatraderBrokers.id, input.brokerId),
          eq(ninjatraderBrokers.userId, ctx.user.id)
        ))
        .limit(1);
      
      if (!brokers || brokers.length === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "NinjaTrader broker not found",
        });
      }
      
      // Generate webhook token
      const webhookToken = `ntw_${uuidv4().replace(/-/g, '')}`;
      
      // Insert webhook
      await db
        .insert(ninjatraderWebhooks)
        .values({
          userId: ctx.user.id,
          brokerId: input.brokerId,
          webhookToken,
          strategyName: input.strategyName,
          strategyDescription: input.strategyDescription || null,
          symbolOverride: input.symbolOverride || null,
          defaultQuantity: input.defaultQuantity,
          useAlertQuantity: input.useAlertQuantity,
          maxQuantity: input.maxQuantity || null,
          orderType: input.orderType,
          isActive: true,
          totalExecutions: 0,
          successfulExecutions: 0,
          failedExecutions: 0,
        });
      
      // Create audit log
      await db.insert(auditLogs).values({
        userId: ctx.user.id,
        eventType: "webhook_created",
        description: `NinjaTrader webhook created: ${input.strategyName}`,
        metadata: JSON.stringify({
          brokerId: input.brokerId,
          strategyName: input.strategyName,
        }),
        ipAddress: ctx.req.ip,
      });
      
      return {
        webhookToken,
        webhookUrl: `https://tradehook.org/api/ninjatrader/webhook/${webhookToken}`,
      };
    }),

  // Update a NinjaTrader webhook
  update: protectedProcedure
    .input(z.object({
      id: z.number(),
      strategyName: z.string().min(1).max(128).optional(),
      strategyDescription: z.string().max(500).optional(),
      symbolOverride: z.string().max(32).optional(),
      defaultQuantity: z.number().min(1).max(100).optional(),
      useAlertQuantity: z.boolean().optional(),
      maxQuantity: z.number().min(1).max(100).optional(),
      orderType: z.enum(["market", "limit", "stop", "stop_limit"]).optional(),
      isActive: z.boolean().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });
      
      // Verify ownership
      const webhooks = await db
        .select()
        .from(ninjatraderWebhooks)
        .where(and(
          eq(ninjatraderWebhooks.id, input.id),
          eq(ninjatraderWebhooks.userId, ctx.user.id)
        ))
        .limit(1);
      
      if (!webhooks || webhooks.length === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "NinjaTrader webhook not found",
        });
      }
      
      // Build update object
      const updateData: any = {};
      if (input.strategyName !== undefined) updateData.strategyName = input.strategyName;
      if (input.strategyDescription !== undefined) updateData.strategyDescription = input.strategyDescription;
      if (input.symbolOverride !== undefined) updateData.symbolOverride = input.symbolOverride;
      if (input.defaultQuantity !== undefined) updateData.defaultQuantity = input.defaultQuantity;
      if (input.useAlertQuantity !== undefined) updateData.useAlertQuantity = input.useAlertQuantity;
      if (input.maxQuantity !== undefined) updateData.maxQuantity = input.maxQuantity;
      if (input.orderType !== undefined) updateData.orderType = input.orderType;
      if (input.isActive !== undefined) updateData.isActive = input.isActive;
      
      await db
        .update(ninjatraderWebhooks)
        .set(updateData)
        .where(eq(ninjatraderWebhooks.id, input.id));
      
      return { success: true };
    }),

  // Delete a NinjaTrader webhook
  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });
      
      // Verify ownership
      const webhooks = await db
        .select()
        .from(ninjatraderWebhooks)
        .where(and(
          eq(ninjatraderWebhooks.id, input.id),
          eq(ninjatraderWebhooks.userId, ctx.user.id)
        ))
        .limit(1);
      
      if (!webhooks || webhooks.length === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "NinjaTrader webhook not found",
        });
      }
      
      const webhook = webhooks[0];
      
      // Delete webhook
      await db
        .delete(ninjatraderWebhooks)
        .where(eq(ninjatraderWebhooks.id, input.id));
      
      // Create audit log
      await db.insert(auditLogs).values({
        userId: ctx.user.id,
        eventType: "webhook_deleted",
        description: `NinjaTrader webhook deleted: ${webhook.strategyName}`,
        metadata: JSON.stringify({
          webhookId: input.id,
          strategyName: webhook.strategyName,
        }),
        ipAddress: ctx.req.ip,
      });
      
      return { success: true };
    }),
});

// ==================== NinjaTrader Signal Router ====================
export const ninjatraderSignalRouter = router({
  // List user's NinjaTrader signals
  list: protectedProcedure
    .input(z.object({
      brokerId: z.number().optional(),
      status: z.string().optional(),
      limit: z.number().min(1).max(100).default(50),
    }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });
      
      let whereClause = eq(ninjatraderSignals.userId, ctx.user.id);
      
      if (input.brokerId) {
        whereClause = and(
          eq(ninjatraderSignals.userId, ctx.user.id),
          eq(ninjatraderSignals.brokerId, input.brokerId)
        ) as any;
      }
      
      if (input.status) {
        whereClause = and(
          eq(ninjatraderSignals.userId, ctx.user.id),
          eq(ninjatraderSignals.status, input.status as any)
        ) as any;
      }
      
      const signals = await db
        .select()
        .from(ninjatraderSignals)
        .where(whereClause)
        .orderBy(desc(ninjatraderSignals.createdAt))
        .limit(input.limit);
      
      return signals;
    }),

  // Get signal stats
  stats: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });
    
    const brokers = await db
      .select()
      .from(ninjatraderBrokers)
      .where(eq(ninjatraderBrokers.userId, ctx.user.id));
    
    const totalSignals = brokers.reduce((sum, b) => sum + (b.totalSignalsReceived || 0), 0);
    const executedSignals = brokers.reduce((sum, b) => sum + (b.totalSignalsExecuted || 0), 0);
    const failedSignals = brokers.reduce((sum, b) => sum + (b.totalSignalsFailed || 0), 0);
    const connectedBrokers = brokers.filter(b => b.connectionStatus === 'connected').length;
    
    return {
      totalBrokers: brokers.length,
      connectedBrokers,
      totalSignals,
      executedSignals,
      failedSignals,
      successRate: totalSignals > 0 ? ((executedSignals / totalSignals) * 100).toFixed(1) : '0',
    };
  }),
});
