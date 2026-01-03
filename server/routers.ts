import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { v4 as uuidv4 } from 'uuid';
import * as speakeasy from 'speakeasy';
import * as QRCode from 'qrcode';
import * as db from "./db";
import { 
  generateKyberKeyPair, 
  generateDilithiumKeyPair,
  pqEncrypt, 
  pqDecrypt,
  generateWebhookToken,
  generateVerificationCode,
  hashDeviceFingerprint,
  encryptForStorage,
  decryptFromStorage,
} from "./crypto/pqc";
import { TradovateClient, Environment } from "./tradovate/client";
import { parseTradingViewAlert, executeTrade, validateIpAddress } from "./webhook/parser";
import { subscriptionRouter } from "./subscriptionRouter";
import { ninjatraderBrokerRouter, ninjatraderWebhookRouter, ninjatraderSignalRouter } from "./ninjatraderRouter";
import { adminRouter } from "./adminRouter";

// ==================== Tradovate Account Router ====================
const tradovateRouter = router({
  // List user's connected Tradovate accounts
  list: protectedProcedure.query(async ({ ctx }) => {
    const accounts = await db.getTradovateAccountsByUser(ctx.user.id);
    return accounts.map(acc => ({
      id: acc.id,
      accountName: acc.accountName,
      accountSpec: acc.accountSpec,
      environment: acc.environment,
      connectionStatus: acc.connectionStatus,
      lastConnected: acc.lastConnected,
      isActive: acc.isActive,
    }));
  }),

  // Connect a new Tradovate account (requires API credentials from Tradovate Trader settings)
  connect: protectedProcedure
    .input(z.object({
      environment: z.enum(['demo', 'live']),
      username: z.string().min(1),
      password: z.string().min(1), // API password (NOT login password)
      cid: z.number().min(1), // Client ID from Tradovate API settings
      sec: z.string().min(1), // API Secret from Tradovate API settings
    }))
    .mutation(async ({ ctx, input }) => {
      const client = new TradovateClient(input.environment as Environment);

      try {
        // Authenticate with credentials and API keys
        const authResponse = await client.authenticate({
          name: input.username,
          password: input.password,
          cid: input.cid,
          sec: input.sec,
        });

        // Check for 2FA requirement
        if (authResponse['p-ticket']) {
          return {
            requires2FA: true,
            pTicket: authResponse['p-ticket'],
            message: 'Two-factor authentication required. Please complete 2FA on Tradovate or disable it for API access.',
          };
        }

        // Get accounts
        const accounts = await client.getAccounts();
        
        // Get or create encryption key
        let encryptionKey = await db.getActiveEncryptionKey('encryption');
        if (!encryptionKey) {
          const keyPair = generateKyberKeyPair();
          const keyId = uuidv4();
          await db.createEncryptionKey({
            keyId,
            algorithm: 'kyber768',
            publicKey: keyPair.publicKey,
            encryptedPrivateKey: encryptForStorage(keyPair.secretKey, process.env.JWT_SECRET || 'default-key'),
            purpose: 'encryption',
            isActive: true,
          });
          encryptionKey = await db.getActiveEncryptionKey('encryption');
        }

        // Encrypt sensitive data (credentials for re-authentication)
        const encryptedAccessToken = pqEncrypt(authResponse.accessToken, encryptionKey!.publicKey!);
        const encryptedMdAccessToken = authResponse.mdAccessToken 
          ? pqEncrypt(authResponse.mdAccessToken, encryptionKey!.publicKey!)
          : null;
        const encryptedUsername = pqEncrypt(input.username, encryptionKey!.publicKey!);
        const encryptedPassword = pqEncrypt(input.password, encryptionKey!.publicKey!);
        const encryptedCid = pqEncrypt(String(input.cid), encryptionKey!.publicKey!);
        const encryptedSec = pqEncrypt(input.sec, encryptionKey!.publicKey!);

        // Store each Tradovate account
        const createdAccounts = [];
        for (const account of accounts) {
          const accountId = await db.createTradovateAccount({
            userId: ctx.user.id,
            tradovateUserId: authResponse.userId,
            tradovateAccountId: account.id,
            accountName: account.name,
            accountSpec: account.name,
            environment: input.environment as 'demo' | 'live',
            encryptedAccessToken: JSON.stringify(encryptedAccessToken),
            encryptedMdAccessToken: encryptedMdAccessToken ? JSON.stringify(encryptedMdAccessToken) : null,
            encryptedUsername: JSON.stringify(encryptedUsername),
            encryptedPassword: JSON.stringify(encryptedPassword),
            encryptedCid: JSON.stringify(encryptedCid),
            encryptedSec: JSON.stringify(encryptedSec),
            encryptionKeyId: encryptionKey!.keyId,
            tokenExpiresAt: new Date(authResponse.expirationTime),
            connectionStatus: 'connected',
            lastConnected: new Date(),
            isActive: true,
          });
          createdAccounts.push({ id: accountId, name: account.name });
        }

        // Create audit log
        await db.createAuditLog({
          userId: ctx.user.id,
          eventType: 'account_connected',
          description: `Connected ${accounts.length} Tradovate account(s) in ${input.environment} environment`,
          ipAddress: ctx.req.ip || ctx.req.headers['x-forwarded-for'] as string,
          userAgent: ctx.req.headers['user-agent'],
        });

        return {
          success: true,
          accounts: createdAccounts,
        };
      } catch (error: any) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: error.message || 'Failed to connect Tradovate account',
        });
      }
    }),

  // Disconnect a Tradovate account
  disconnect: protectedProcedure
    .input(z.object({ accountId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await db.deleteTradovateAccount(input.accountId, ctx.user.id);
      
      await db.createAuditLog({
        userId: ctx.user.id,
        eventType: 'account_disconnected',
        description: `Disconnected Tradovate account ${input.accountId}`,
        ipAddress: ctx.req.ip || ctx.req.headers['x-forwarded-for'] as string,
      });

      return { success: true };
    }),

  // Get account balance and positions
  getAccountInfo: protectedProcedure
    .input(z.object({ accountId: z.number() }))
    .query(async ({ ctx, input }) => {
      const account = await db.getTradovateAccountById(input.accountId);
      if (!account || account.userId !== ctx.user.id) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Account not found' });
      }

      // Decrypt access token
      const encryptionKey = await db.getEncryptionKeyById(account.encryptionKeyId!);
      if (!encryptionKey) {
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Encryption key not found' });
      }

      const privateKey = decryptFromStorage(encryptionKey.encryptedPrivateKey!, process.env.JWT_SECRET || 'default-key');
      const accessToken = pqDecrypt(JSON.parse(account.encryptedAccessToken!), privateKey);

      const client = new TradovateClient(account.environment as Environment);
      client.setAccessToken(accessToken, undefined, account.tokenExpiresAt || undefined);

      try {
        const [positions, cashBalance] = await Promise.all([
          client.getPositions(account.tradovateAccountId!),
          client.getCashBalance(account.tradovateAccountId!),
        ]);

        return {
          accountName: account.accountName,
          environment: account.environment,
          positions,
          cashBalance,
        };
      } catch (error: any) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: error.message || 'Failed to fetch account info',
        });
      }
    }),
});

// ==================== Webhook Router ====================
const webhookRouter = router({
  // List user's webhooks
  list: protectedProcedure.query(async ({ ctx }) => {
    const webhooks = await db.getWebhooksByUser(ctx.user.id);
    return webhooks.map(wh => ({
      id: wh.id,
      webhookToken: wh.webhookToken,
      strategyName: wh.strategyName,
      strategyDescription: wh.strategyDescription,
      tradovateAccountId: wh.tradovateAccountId,
      symbolOverride: wh.symbolOverride,
      defaultQuantity: wh.defaultQuantity,
      useAlertQuantity: wh.useAlertQuantity,
      maxQuantity: wh.maxQuantity,
      orderType: wh.orderType,
      requireIpWhitelist: wh.requireIpWhitelist,
      isActive: wh.isActive,
      totalExecutions: wh.totalExecutions,
      successfulExecutions: wh.successfulExecutions,
      failedExecutions: wh.failedExecutions,
      lastExecutedAt: wh.lastExecutedAt,
      createdAt: wh.createdAt,
    }));
  }),

  // Create a new webhook
  create: protectedProcedure
    .input(z.object({
      tradovateAccountId: z.number(),
      strategyName: z.string().min(1).max(128),
      strategyDescription: z.string().optional(),
      symbolOverride: z.string().optional(),
      defaultQuantity: z.number().min(1).default(1),
      useAlertQuantity: z.boolean().default(true),
      maxQuantity: z.number().optional(),
      orderType: z.enum(['market', 'limit', 'stop', 'stop_limit']).default('market'),
      requireIpWhitelist: z.boolean().default(false),
    }))
    .mutation(async ({ ctx, input }) => {
      // Verify the account belongs to the user
      const account = await db.getTradovateAccountById(input.tradovateAccountId);
      if (!account || account.userId !== ctx.user.id) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Tradovate account not found' });
      }

      const webhookToken = generateWebhookToken();

      const webhookId = await db.createWebhook({
        userId: ctx.user.id,
        tradovateAccountId: input.tradovateAccountId,
        webhookToken,
        strategyName: input.strategyName,
        strategyDescription: input.strategyDescription,
        symbolOverride: input.symbolOverride,
        defaultQuantity: input.defaultQuantity,
        useAlertQuantity: input.useAlertQuantity,
        maxQuantity: input.maxQuantity,
        orderType: input.orderType,
        requireIpWhitelist: input.requireIpWhitelist,
        isActive: true,
      });

      await db.createAuditLog({
        userId: ctx.user.id,
        eventType: 'webhook_created',
        description: `Created webhook "${input.strategyName}" for account ${account.accountName}`,
        ipAddress: ctx.req.ip || ctx.req.headers['x-forwarded-for'] as string,
      });

      return {
        id: webhookId,
        webhookToken,
        webhookUrl: `/api/webhook/${webhookToken}`,
      };
    }),

  // Update a webhook
  update: protectedProcedure
    .input(z.object({
      id: z.number(),
      strategyName: z.string().min(1).max(128).optional(),
      strategyDescription: z.string().optional(),
      symbolOverride: z.string().optional(),
      defaultQuantity: z.number().min(1).optional(),
      useAlertQuantity: z.boolean().optional(),
      maxQuantity: z.number().optional(),
      orderType: z.enum(['market', 'limit', 'stop', 'stop_limit']).optional(),
      requireIpWhitelist: z.boolean().optional(),
      isActive: z.boolean().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const { id, ...updates } = input;
      await db.updateWebhook(id, ctx.user.id, updates);
      return { success: true };
    }),

  // Delete a webhook
  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await db.deleteWebhook(input.id, ctx.user.id);
      
      await db.createAuditLog({
        userId: ctx.user.id,
        eventType: 'webhook_deleted',
        description: `Deleted webhook ${input.id}`,
        ipAddress: ctx.req.ip || ctx.req.headers['x-forwarded-for'] as string,
      });

      return { success: true };
    }),

  // Regenerate webhook token
  regenerateToken: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const newToken = generateWebhookToken();
      await db.updateWebhook(input.id, ctx.user.id, { webhookToken: newToken });
      return { webhookToken: newToken };
    }),

  // Get execution history for a webhook
  getExecutions: protectedProcedure
    .input(z.object({ webhookId: z.number(), limit: z.number().default(50) }))
    .query(async ({ ctx, input }) => {
      const webhook = await db.getWebhookById(input.webhookId);
      if (!webhook || webhook.userId !== ctx.user.id) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Webhook not found' });
      }

      return await db.getTradeExecutionsByWebhook(input.webhookId, input.limit);
    }),
});

// ==================== Security Router ====================
const securityRouter = router({
  // Get security settings
  getSettings: protectedProcedure.query(async ({ ctx }) => {
    const settings = await db.getSecuritySettings(ctx.user.id);
    return settings || {
      enforceIpWhitelist: false,
      allowTradingViewIps: true,
      require2faForTrades: false,
      require2faForSettings: true,
      sessionTimeoutMinutes: 60,
      notifyOnTrade: true,
      notifyOnLogin: true,
      notifyOnError: true,
    };
  }),

  // Update security settings
  updateSettings: protectedProcedure
    .input(z.object({
      enforceIpWhitelist: z.boolean().optional(),
      allowTradingViewIps: z.boolean().optional(),
      require2faForTrades: z.boolean().optional(),
      require2faForSettings: z.boolean().optional(),
      sessionTimeoutMinutes: z.number().min(5).max(1440).optional(),
      notifyOnTrade: z.boolean().optional(),
      notifyOnLogin: z.boolean().optional(),
      notifyOnError: z.boolean().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await db.upsertSecuritySettings(ctx.user.id, input);
      
      await db.createAuditLog({
        userId: ctx.user.id,
        eventType: 'settings_changed',
        description: 'Updated security settings',
        metadata: input,
        ipAddress: ctx.req.ip || ctx.req.headers['x-forwarded-for'] as string,
      });

      return { success: true };
    }),

  // Setup 2FA
  setup2FA: protectedProcedure.mutation(async ({ ctx }) => {
    const secret = speakeasy.generateSecret({
      name: `TradovateWebhook:${ctx.user.email || ctx.user.name}`,
      length: 32,
    });

    // Generate QR code
    const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url!);

    // Store encrypted secret temporarily (will be confirmed on verify)
    const encryptedSecret = encryptForStorage(secret.base32, process.env.JWT_SECRET || 'default-key');

    return {
      secret: secret.base32,
      qrCode: qrCodeUrl,
      tempSecret: encryptedSecret,
    };
  }),

  // Verify and enable 2FA
  verify2FA: protectedProcedure
    .input(z.object({
      tempSecret: z.string(),
      code: z.string().length(6),
    }))
    .mutation(async ({ ctx, input }) => {
      const secret = decryptFromStorage(input.tempSecret, process.env.JWT_SECRET || 'default-key');

      const verified = speakeasy.totp.verify({
        secret,
        encoding: 'base32',
        token: input.code,
        window: 2,
      });

      if (!verified) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invalid verification code' });
      }

      // Store the secret and enable 2FA
      const encryptedSecret = encryptForStorage(secret, process.env.JWT_SECRET || 'default-key');
      await db.updateUser2FA(ctx.user.id, true, encryptedSecret);

      await db.createAuditLog({
        userId: ctx.user.id,
        eventType: '2fa_enabled',
        description: 'Two-factor authentication enabled',
        ipAddress: ctx.req.ip || ctx.req.headers['x-forwarded-for'] as string,
      });

      return { success: true };
    }),

  // Disable 2FA
  disable2FA: protectedProcedure
    .input(z.object({ code: z.string().length(6) }))
    .mutation(async ({ ctx, input }) => {
      const user = await db.getUserById(ctx.user.id);
      if (!user?.twoFactorSecret) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: '2FA is not enabled' });
      }

      const secret = decryptFromStorage(user.twoFactorSecret, process.env.JWT_SECRET || 'default-key');
      const verified = speakeasy.totp.verify({
        secret,
        encoding: 'base32',
        token: input.code,
        window: 2,
      });

      if (!verified) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invalid verification code' });
      }

      await db.updateUser2FA(ctx.user.id, false, undefined);

      await db.createAuditLog({
        userId: ctx.user.id,
        eventType: '2fa_disabled',
        description: 'Two-factor authentication disabled',
        ipAddress: ctx.req.ip || ctx.req.headers['x-forwarded-for'] as string,
      });

      return { success: true };
    }),

  // Get IP whitelist
  getIpWhitelist: protectedProcedure.query(async ({ ctx }) => {
    return await db.getIpWhitelistByUser(ctx.user.id);
  }),

  // Add IP to whitelist
  addIpWhitelist: protectedProcedure
    .input(z.object({
      ipAddress: z.string().min(1),
      cidrRange: z.string().optional(),
      description: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const id = await db.createIpWhitelist({
        userId: ctx.user.id,
        ipAddress: input.ipAddress,
        cidrRange: input.cidrRange,
        description: input.description,
        isActive: true,
      });

      await db.createAuditLog({
        userId: ctx.user.id,
        eventType: 'ip_whitelisted',
        description: `Added IP ${input.ipAddress} to whitelist`,
        ipAddress: ctx.req.ip || ctx.req.headers['x-forwarded-for'] as string,
      });

      return { id };
    }),

  // Remove IP from whitelist
  removeIpWhitelist: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await db.deleteIpWhitelist(input.id, ctx.user.id);

      await db.createAuditLog({
        userId: ctx.user.id,
        eventType: 'ip_removed',
        description: `Removed IP whitelist entry ${input.id}`,
        ipAddress: ctx.req.ip || ctx.req.headers['x-forwarded-for'] as string,
      });

      return { success: true };
    }),

  // Get trusted devices
  getTrustedDevices: protectedProcedure.query(async ({ ctx }) => {
    return await db.getTrustedDevicesByUser(ctx.user.id);
  }),

  // Remove trusted device
  removeTrustedDevice: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await db.deactivateTrustedDevice(input.id, ctx.user.id);

      await db.createAuditLog({
        userId: ctx.user.id,
        eventType: 'device_removed',
        description: `Removed trusted device ${input.id}`,
        ipAddress: ctx.req.ip || ctx.req.headers['x-forwarded-for'] as string,
      });

      return { success: true };
    }),

  // Get audit logs
  getAuditLogs: protectedProcedure
    .input(z.object({ limit: z.number().default(100) }))
    .query(async ({ ctx, input }) => {
      return await db.getAuditLogsByUser(ctx.user.id, input.limit);
    }),
});

// ==================== Risk Management Router ====================
const riskRouter = router({
  // Get risk settings for an account
  getSettings: protectedProcedure
    .input(z.object({ tradovateAccountId: z.number() }))
    .query(async ({ ctx, input }) => {
      // Verify user owns this account
      const account = await db.getTradovateAccountById(input.tradovateAccountId);
      if (!account || account.userId !== ctx.user.id) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Account not found' });
      }
      
      const settings = await db.getRiskSettings(input.tradovateAccountId);
      return settings || {
        tradovateAccountId: input.tradovateAccountId,
        dailyLossLimit: null,
        maxDrawdown: null,
        maxPositionSize: null,
        killSwitchActive: false,
        killSwitchReason: null,
        peakBalance: null
      };
    }),

  // Get all risk settings for user
  getAllSettings: protectedProcedure.query(async ({ ctx }) => {
    return await db.getRiskSettingsByUser(ctx.user.id);
  }),

  // Update risk settings
  updateSettings: protectedProcedure
    .input(z.object({
      tradovateAccountId: z.number(),
      dailyLossLimit: z.string().nullable().optional(),
      maxDrawdown: z.string().nullable().optional(),
      maxPositionSize: z.number().nullable().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      // Verify user owns this account
      const account = await db.getTradovateAccountById(input.tradovateAccountId);
      if (!account || account.userId !== ctx.user.id) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Account not found' });
      }

      await db.upsertRiskSettings({
        userId: ctx.user.id,
        tradovateAccountId: input.tradovateAccountId,
        dailyLossLimit: input.dailyLossLimit,
        maxDrawdown: input.maxDrawdown,
        maxPositionSize: input.maxPositionSize,
      });

      await db.createAuditLog({
        userId: ctx.user.id,
        eventType: 'risk_settings_updated',
        description: `Updated risk settings for account ${account.accountName}`,
        metadata: JSON.stringify(input),
        ipAddress: ctx.req.ip || ctx.req.headers['x-forwarded-for'] as string,
      });

      return { success: true };
    }),

  // Activate kill switch
  activateKillSwitch: protectedProcedure
    .input(z.object({
      tradovateAccountId: z.number(),
      reason: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const account = await db.getTradovateAccountById(input.tradovateAccountId);
      if (!account || account.userId !== ctx.user.id) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Account not found' });
      }

      // Ensure risk settings exist
      await db.upsertRiskSettings({
        userId: ctx.user.id,
        tradovateAccountId: input.tradovateAccountId,
        killSwitchActive: true,
        killSwitchReason: input.reason || 'Manual activation',
        killSwitchActivatedAt: new Date(),
      });

      await db.createAuditLog({
        userId: ctx.user.id,
        eventType: 'kill_switch_activated',
        description: `Kill switch activated for account ${account.accountName}: ${input.reason || 'Manual activation'}`,
        metadata: JSON.stringify({ accountId: input.tradovateAccountId, reason: input.reason }),
        ipAddress: ctx.req.ip || ctx.req.headers['x-forwarded-for'] as string,
      });

      return { success: true };
    }),

  // Deactivate kill switch
  deactivateKillSwitch: protectedProcedure
    .input(z.object({ tradovateAccountId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const account = await db.getTradovateAccountById(input.tradovateAccountId);
      if (!account || account.userId !== ctx.user.id) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Account not found' });
      }

      await db.deactivateKillSwitch(input.tradovateAccountId);

      await db.createAuditLog({
        userId: ctx.user.id,
        eventType: 'kill_switch_deactivated',
        description: `Kill switch deactivated for account ${account.accountName}`,
        metadata: JSON.stringify({ accountId: input.tradovateAccountId }),
        ipAddress: ctx.req.ip || ctx.req.headers['x-forwarded-for'] as string,
      });

      return { success: true };
    }),
});

// ==================== Analytics Router ====================
const analyticsRouter = router({
  // Get performance stats
  getStats: protectedProcedure
    .input(z.object({ tradovateAccountId: z.number().optional() }))
    .query(async ({ ctx, input }) => {
      if (input.tradovateAccountId) {
        const account = await db.getTradovateAccountById(input.tradovateAccountId);
        if (!account || account.userId !== ctx.user.id) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Account not found' });
        }
      }
      
      return await db.getPerformanceStats(ctx.user.id, input.tradovateAccountId);
    }),

  // Get daily performance history
  getDailyHistory: protectedProcedure
    .input(z.object({ 
      tradovateAccountId: z.number().optional(),
      limit: z.number().default(30)
    }))
    .query(async ({ ctx, input }) => {
      if (input.tradovateAccountId) {
        return await db.getDailyPerformanceHistory(input.tradovateAccountId, input.limit);
      }
      return await db.getDailyPerformanceByUser(ctx.user.id, input.limit);
    }),

  // Get today's performance
  getToday: protectedProcedure
    .input(z.object({ tradovateAccountId: z.number() }))
    .query(async ({ ctx, input }) => {
      const account = await db.getTradovateAccountById(input.tradovateAccountId);
      if (!account || account.userId !== ctx.user.id) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Account not found' });
      }
      
      const today = new Date().toISOString().split('T')[0];
      return await db.getDailyPerformance(input.tradovateAccountId, today);
    }),
});

// ==================== Trade History Router ====================
const tradeRouter = router({
  // Get recent trade executions
  getHistory: protectedProcedure
    .input(z.object({ limit: z.number().default(50) }))
    .query(async ({ ctx, input }) => {
      return await db.getTradeExecutionsByUser(ctx.user.id, input.limit);
    }),

  // Get dashboard stats
  getStats: protectedProcedure.query(async ({ ctx }) => {
    const [accounts, webhooks, trades] = await Promise.all([
      db.getTradovateAccountsByUser(ctx.user.id),
      db.getWebhooksByUser(ctx.user.id),
      db.getTradeExecutionsByUser(ctx.user.id, 1000),
    ]);

    const totalExecutions = trades.length;
    const successfulTrades = trades.filter(t => t.executionStatus === 'filled').length;
    const failedTrades = trades.filter(t => t.executionStatus === 'error' || t.executionStatus === 'rejected').length;
    const activeWebhooks = webhooks.filter(w => w.isActive).length;
    const connectedAccounts = accounts.filter(a => a.connectionStatus === 'connected').length;

    return {
      totalAccounts: accounts.length,
      connectedAccounts,
      totalWebhooks: webhooks.length,
      activeWebhooks,
      totalExecutions,
      successfulTrades,
      failedTrades,
      successRate: totalExecutions > 0 ? (successfulTrades / totalExecutions * 100).toFixed(1) : '0',
    };
  }),
});

// ==================== User Router ====================
const userRouter = router({
  // Get current user profile
  me: protectedProcedure.query(async ({ ctx }) => {
    const user = await db.getUserById(ctx.user.id);
    if (!user) {
      throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });
    }
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      personalEmail: user.personalEmail,
      personalEmailVerified: user.personalEmailVerified,
      tradovateUserId: user.tradovateUserId,
      role: user.role,
      isLifetimeWhitelisted: user.isLifetimeWhitelisted,
    };
  }),

  // Update personal email
  updatePersonalEmail: protectedProcedure
    .input(z.object({
      email: z.string().email('Please enter a valid email address'),
    }))
    .mutation(async ({ ctx, input }) => {
      // Validate email is not a Tradovate email
      if (input.email.toLowerCase().includes('@tradovate')) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Please use a personal email address, not your Tradovate account email.',
        });
      }

      // Update the user's personal email
      await db.updateUserPersonalEmail(ctx.user.id, input.email);

      return { success: true, email: input.email };
    }),
});

// ==================== Main App Router ====================
export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  user: userRouter,
  tradovate: tradovateRouter,
  webhook: webhookRouter,
  security: securityRouter,
  trade: tradeRouter,
  risk: riskRouter,
  analytics: analyticsRouter,
  subscription: subscriptionRouter,
  ninjatraderBroker: ninjatraderBrokerRouter,
  ninjatraderWebhook: ninjatraderWebhookRouter,
  ninjatraderSignal: ninjatraderSignalRouter,
  admin: adminRouter,
});

export type AppRouter = typeof appRouter;
