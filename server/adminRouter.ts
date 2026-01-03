/**
 * Admin Router
 * 
 * Provides admin-only endpoints for:
 * - Subscription management
 * - User whitelist management
 * - Email broadcasts
 * - System statistics
 */

import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, protectedProcedure } from './_core/trpc';
import { getDb } from './db';
import { users, subscriptions, auditLogs } from '../drizzle/schema';
import { eq, desc, like, or, and, count, sql } from 'drizzle-orm';
import { subscriptionEmailService } from './_core/subscriptionEmailService';
import { logger } from './_core/logger';

// Admin-only procedure
const adminProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  const database = await getDb();
  if (!database) {
    throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Database not available' });
  }
  
  const userResult = await database.select({ role: users.role })
    .from(users)
    .where(eq(users.id, ctx.user.id))
    .limit(1);
  
  if (userResult[0]?.role !== 'admin') {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Admin access required' });
  }
  
  return next();
});

export const adminRouter = router({
  /**
   * Get dashboard statistics
   */
  getStats: adminProcedure.query(async () => {
    const database = await getDb();
    if (!database) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR' });
    
    const [
      totalUsers,
      activeSubscriptions,
      whitelistedUsers,
      recentSignups
    ] = await Promise.all([
      database.select({ count: count() }).from(users),
      database.select({ count: count() }).from(subscriptions).where(eq(subscriptions.status, 'active')),
      database.select({ count: count() }).from(users).where(eq(users.isLifetimeWhitelisted, true)),
      database.select({ count: count() }).from(users).where(
        sql`${users.createdAt} > DATE_SUB(NOW(), INTERVAL 7 DAY)`
      ),
    ]);
    
    return {
      totalUsers: totalUsers[0]?.count || 0,
      activeSubscriptions: activeSubscriptions[0]?.count || 0,
      whitelistedUsers: whitelistedUsers[0]?.count || 0,
      recentSignups: recentSignups[0]?.count || 0,
    };
  }),
  
  /**
   * List all users with subscription status
   */
  listUsers: adminProcedure
    .input(z.object({
      page: z.number().min(1).default(1),
      limit: z.number().min(1).max(100).default(20),
      search: z.string().optional(),
      filter: z.enum(['all', 'active', 'inactive', 'whitelisted']).default('all'),
    }))
    .query(async ({ input }) => {
      const database = await getDb();
      if (!database) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR' });
      
      const offset = (input.page - 1) * input.limit;
      
      // Build where clause
      let whereClause = undefined;
      
      if (input.search) {
        whereClause = or(
          like(users.email, `%${input.search}%`),
          like(users.personalEmail, `%${input.search}%`),
          like(users.name, `%${input.search}%`)
        );
      }
      
      // Get users with their subscription status
      const userList = await database
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          personalEmail: users.personalEmail,
          personalEmailVerified: users.personalEmailVerified,
          role: users.role,
          isLifetimeWhitelisted: users.isLifetimeWhitelisted,
          whitelistedReason: users.whitelistedReason,
          createdAt: users.createdAt,
          lastSignedIn: users.lastSignedIn,
          subscriptionStatus: subscriptions.status,
          subscriptionEnd: subscriptions.currentPeriodEnd,
        })
        .from(users)
        .leftJoin(subscriptions, eq(users.id, subscriptions.userId))
        .where(whereClause)
        .orderBy(desc(users.createdAt))
        .limit(input.limit)
        .offset(offset);
      
      // Get total count
      const totalResult = await database
        .select({ count: count() })
        .from(users)
        .where(whereClause);
      
      return {
        users: userList,
        total: totalResult[0]?.count || 0,
        page: input.page,
        totalPages: Math.ceil((totalResult[0]?.count || 0) / input.limit),
      };
    }),
  
  /**
   * Get single user details
   */
  getUser: adminProcedure
    .input(z.object({ userId: z.number() }))
    .query(async ({ input }) => {
      const database = await getDb();
      if (!database) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR' });
      
      const userResult = await database.select().from(users).where(eq(users.id, input.userId)).limit(1);
      
      if (!userResult.length) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });
      }
      
      const subscription = await database.select().from(subscriptions).where(eq(subscriptions.userId, input.userId)).limit(1);
      
      // Get recent audit logs
      const recentLogs = await database.select().from(auditLogs)
        .where(eq(auditLogs.userId, input.userId))
        .orderBy(desc(auditLogs.createdAt))
        .limit(20);
      
      return {
        user: userResult[0],
        subscription: subscription[0] || null,
        recentLogs,
      };
    }),
  
  /**
   * Whitelist a user for lifetime free access
   */
  whitelistUser: adminProcedure
    .input(z.object({
      userId: z.number().optional(),
      email: z.string().email().optional(),
      reason: z.string().min(1).max(255),
    }))
    .mutation(async ({ input, ctx }) => {
      const database = await getDb();
      if (!database) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR' });
      
      if (!input.userId && !input.email) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Must provide userId or email' });
      }
      
      let targetUser;
      
      if (input.userId) {
        const result = await database.select().from(users).where(eq(users.id, input.userId)).limit(1);
        targetUser = result[0];
      } else if (input.email) {
        const result = await database.select().from(users).where(
          or(eq(users.email, input.email), eq(users.personalEmail, input.email))
        ).limit(1);
        targetUser = result[0];
      }
      
      if (!targetUser) {
        // If user doesn't exist yet, create a placeholder record
        if (input.email) {
          logger.info('Email whitelisted for future user', { email: input.email, reason: input.reason });
          
          const result = await database.insert(users).values({
            openId: `whitelist_${input.email.toLowerCase()}`,
            email: input.email,
            isLifetimeWhitelisted: true,
            whitelistedAt: new Date(),
            whitelistedReason: input.reason,
          });
          
          return { 
            success: true, 
            message: `Email ${input.email} whitelisted. Access will be granted when they sign up.`,
            userId: result[0].insertId,
          };
        }
        throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });
      }
      
      // Update existing user
      await database
        .update(users)
        .set({
          isLifetimeWhitelisted: true,
          whitelistedAt: new Date(),
          whitelistedReason: input.reason,
        })
        .where(eq(users.id, targetUser.id));
      
      // Log the action
      await database.insert(auditLogs).values({
        userId: targetUser.id,
        eventType: 'settings_changed',
        description: `User whitelisted by admin: ${input.reason}`,
        metadata: JSON.stringify({
          adminId: ctx.user.id,
          reason: input.reason,
        }),
        ipAddress: 'admin',
      });
      
      logger.info('User whitelisted', { 
        userId: targetUser.id, 
        email: targetUser.email,
        reason: input.reason,
        adminId: ctx.user.id 
      });
      
      return { 
        success: true, 
        message: `User ${targetUser.email || targetUser.id} has been whitelisted.`,
        userId: targetUser.id,
      };
    }),
  
  /**
   * Remove user from whitelist
   */
  removeWhitelist: adminProcedure
    .input(z.object({ userId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const database = await getDb();
      if (!database) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR' });
      
      await database
        .update(users)
        .set({
          isLifetimeWhitelisted: false,
          whitelistedAt: null,
          whitelistedReason: null,
        })
        .where(eq(users.id, input.userId));
      
      // Log the action
      await database.insert(auditLogs).values({
        userId: input.userId,
        eventType: 'settings_changed',
        description: 'User removed from whitelist by admin',
        metadata: JSON.stringify({ adminId: ctx.user.id }),
        ipAddress: 'admin',
      });
      
      return { success: true };
    }),
  
  /**
   * Update user's personal email
   */
  updateUserEmail: adminProcedure
    .input(z.object({
      userId: z.number(),
      personalEmail: z.string().email(),
    }))
    .mutation(async ({ input }) => {
      const database = await getDb();
      if (!database) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR' });
      
      await database
        .update(users)
        .set({
          personalEmail: input.personalEmail,
          personalEmailVerified: true,
          personalEmailVerifiedAt: new Date(),
        })
        .where(eq(users.id, input.userId));
      
      return { success: true };
    }),
  
  /**
   * Cancel user's subscription
   */
  cancelSubscription: adminProcedure
    .input(z.object({
      userId: z.number(),
      immediate: z.boolean().default(false),
    }))
    .mutation(async ({ input, ctx }) => {
      const database = await getDb();
      if (!database) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR' });
      
      const subscription = await database.select().from(subscriptions).where(eq(subscriptions.userId, input.userId)).limit(1);
      
      if (!subscription.length) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Subscription not found' });
      }
      
      if (input.immediate) {
        await database
          .update(subscriptions)
          .set({
            status: 'canceled',
            canceledAt: new Date(),
          })
          .where(eq(subscriptions.userId, input.userId));
      } else {
        await database
          .update(subscriptions)
          .set({
            cancelAtPeriodEnd: true,
          })
          .where(eq(subscriptions.userId, input.userId));
      }
      
      // Log the action
      await database.insert(auditLogs).values({
        userId: input.userId,
        eventType: 'settings_changed',
        description: `Subscription canceled by admin (immediate: ${input.immediate})`,
        metadata: JSON.stringify({ adminId: ctx.user.id }),
        ipAddress: 'admin',
      });
      
      return { success: true };
    }),
  
  /**
   * Grant subscription to user
   */
  grantSubscription: adminProcedure
    .input(z.object({
      userId: z.number(),
      months: z.number().min(1).max(12).default(1),
    }))
    .mutation(async ({ input, ctx }) => {
      const database = await getDb();
      if (!database) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR' });
      
      const now = new Date();
      const endDate = new Date(now);
      endDate.setMonth(endDate.getMonth() + input.months);
      
      // Check if subscription exists
      const existingSub = await database.select().from(subscriptions).where(eq(subscriptions.userId, input.userId)).limit(1);
      
      if (existingSub.length) {
        // Update existing subscription
        await database
          .update(subscriptions)
          .set({
            status: 'active',
            currentPeriodStart: now,
            currentPeriodEnd: endDate,
            cancelAtPeriodEnd: false,
            canceledAt: null,
          })
          .where(eq(subscriptions.userId, input.userId));
      } else {
        // Create new subscription
        await database.insert(subscriptions).values({
          userId: input.userId,
          status: 'active',
          currentPeriodStart: now,
          currentPeriodEnd: endDate,
          planName: 'Pro (Admin Granted)',
          planAmount: 0,
        });
      }
      
      // Log the action
      await database.insert(auditLogs).values({
        userId: input.userId,
        eventType: 'settings_changed',
        description: `${input.months} month(s) subscription granted by admin`,
        metadata: JSON.stringify({ adminId: ctx.user.id, months: input.months }),
        ipAddress: 'admin',
      });
      
      return { success: true, endDate };
    }),
  
  /**
   * Send email broadcast to subscribers
   */
  sendBroadcast: adminProcedure
    .input(z.object({
      subject: z.string().min(1).max(200),
      htmlContent: z.string().min(1),
      textContent: z.string().min(1),
      targetUserIds: z.array(z.number()).optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const result = await subscriptionEmailService.sendAdminBroadcast(
        input.subject,
        input.htmlContent,
        input.textContent,
        input.targetUserIds
      );
      
      // Log the broadcast
      const database = await getDb();
      if (database) {
        await database.insert(auditLogs).values({
          userId: ctx.user.id,
          eventType: 'settings_changed',
          description: `Broadcast sent: ${input.subject}`,
          metadata: JSON.stringify({
            sent: result.sent,
            failed: result.failed,
            targetCount: input.targetUserIds?.length || 'all',
          }),
          ipAddress: 'admin',
        });
      }
      
      return result;
    }),
  
  /**
   * Get audit logs
   */
  getAuditLogs: adminProcedure
    .input(z.object({
      page: z.number().min(1).default(1),
      limit: z.number().min(1).max(100).default(50),
      userId: z.number().optional(),
      eventType: z.string().optional(),
    }))
    .query(async ({ input }) => {
      const database = await getDb();
      if (!database) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR' });
      
      const offset = (input.page - 1) * input.limit;
      
      let whereClause = undefined;
      if (input.userId) {
        whereClause = eq(auditLogs.userId, input.userId);
      }
      if (input.eventType) {
        const eventTypeClause = eq(auditLogs.eventType, input.eventType as any);
        whereClause = whereClause ? and(whereClause, eventTypeClause) : eventTypeClause;
      }
      
      const logs = await database.select().from(auditLogs)
        .where(whereClause)
        .orderBy(desc(auditLogs.createdAt))
        .limit(input.limit)
        .offset(offset);
      
      const totalResult = await database
        .select({ count: count() })
        .from(auditLogs)
        .where(whereClause);
      
      return {
        logs,
        total: totalResult[0]?.count || 0,
        page: input.page,
        totalPages: Math.ceil((totalResult[0]?.count || 0) / input.limit),
      };
    }),
});

export type AdminRouter = typeof adminRouter;
