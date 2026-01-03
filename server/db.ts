import { eq, and, desc, gte, lte, isNull, sql, count, sum, avg, max, min } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { 
  InsertUser, users, 
  tradovateAccounts, InsertTradovateAccount, TradovateAccount,
  webhooks, InsertWebhook, Webhook,
  tradeExecutions, InsertTradeExecution, TradeExecution,
  ipWhitelist, InsertIpWhitelist, IpWhitelist,
  trustedDevices, InsertTrustedDevice, TrustedDevice,
  verificationCodes, InsertVerificationCode, VerificationCode,
  securitySettings, InsertSecuritySettings, SecuritySettings,
  auditLogs, InsertAuditLog, AuditLog,
  encryptionKeys, InsertEncryptionKey, EncryptionKey,
  // Journal feature tables
  tradeFills, InsertTradeFill, TradeFill,
  positionHistory, InsertPositionHistory, PositionHistory,
  journalEntries, InsertJournalEntry, JournalEntry,
  journalInsights, InsertJournalInsight, JournalInsight,
  websocketSyncState, InsertWebsocketSyncState, WebsocketSyncState,
  tradeSyncQueue, InsertTradeSyncQueue, TradeSyncQueue,
  // Risk management tables
  riskSettings, RiskSettings as SchemaRiskSettings, InsertRiskSettings as SchemaInsertRiskSettings,
  dailyPerformance, DailyPerformance as SchemaDailyPerformance, InsertDailyPerformance as SchemaInsertDailyPerformance,
} from "../drizzle/schema";
import { ENV } from './_core/env';
import { 
  withDbErrorHandling, 
  withDbErrorHandlingArray, 
  withDbErrorHandlingRequired,
  withDbRetry,
  getDbMetrics,
  checkDbHealth 
} from './_core/dbWrapper';
import { DatabaseError, DatabaseConnectionError, NotFoundError } from './_core/errors';

let _db: ReturnType<typeof drizzle> | null = null;
let _pool: mysql.Pool | null = null;

// ============================================================================
// CONNECTION POOLING CONFIGURATION
// Optimized for high-frequency polling (NinjaTrader 500ms intervals)
// ============================================================================
const POOL_CONFIG = {
  connectionLimit: 20,        // Max concurrent connections
  queueLimit: 50,             // Max queued connection requests
  waitForConnections: true,   // Wait for available connection
  connectTimeout: 10000,      // 10 second connection timeout
  acquireTimeout: 10000,      // 10 second acquire timeout
  idleTimeout: 60000,         // Close idle connections after 60s
  enableKeepAlive: true,      // Keep connections alive
  keepAliveInitialDelay: 10000, // Initial keep-alive delay
};

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      // Create connection pool for better performance
      if (!_pool) {
        _pool = mysql.createPool({
          uri: process.env.DATABASE_URL,
          ...POOL_CONFIG,
        });
        
        // Test connection with retry
        let connected = false;
        let lastError: Error | null = null;
        
        for (let attempt = 1; attempt <= 3; attempt++) {
          try {
            const conn = await _pool.getConnection();
            conn.release();
            connected = true;
            break;
          } catch (err) {
            lastError = err as Error;
            console.warn(`[Database] Connection attempt ${attempt}/3 failed:`, (err as Error).message);
            if (attempt < 3) {
              await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
            }
          }
        }
        
        if (!connected) {
          throw new DatabaseConnectionError(
            `Failed to connect to database after 3 attempts: ${lastError?.message}`,
            lastError || undefined
          );
        }
        
        console.log('[Database] Connection pool initialized with', POOL_CONFIG.connectionLimit, 'connections');
      }
      
      _db = drizzle(_pool);
    } catch (error) {
      console.error("[Database] Failed to connect:", error);
      _db = null;
      _pool = null;
      
      // Re-throw DatabaseConnectionError, wrap others
      if (error instanceof DatabaseConnectionError) {
        throw error;
      }
      throw new DatabaseConnectionError(
        `Database initialization failed: ${(error as Error).message}`,
        error as Error
      );
    }
  }
  return _db;
}

/**
 * Get database instance with non-null assertion.
 * Throws an error if database is unavailable.
 * Use this instead of getDb() when you need guaranteed database access.
 */
export async function requireDb() {
  const db = await getDb();
  if (!db) {
    throw new DatabaseConnectionError(
      'Database connection unavailable. Check DATABASE_URL environment variable.'
    );
  }
  return db;
}

// Get raw pool for direct queries (used in migrations)
export function getPool() {
  return _pool;
}

/**
 * Check database health and return metrics
 */
export async function getDatabaseHealth(): Promise<{
  healthy: boolean;
  latencyMs: number;
  poolStats: {
    connectionLimit: number;
    activeConnections: number;
  };
  metrics: ReturnType<typeof getDbMetrics>;
  error?: string;
}> {
  const metrics = getDbMetrics();
  
  if (!_pool) {
    return {
      healthy: false,
      latencyMs: 0,
      poolStats: { connectionLimit: 0, activeConnections: 0 },
      metrics,
      error: 'Database pool not initialized',
    };
  }
  
  const health = await checkDbHealth(_pool);
  
  return {
    healthy: health.healthy,
    latencyMs: health.latencyMs,
    poolStats: {
      connectionLimit: POOL_CONFIG.connectionLimit,
      activeConnections: (_pool as any).pool?._allConnections?.length || 0,
    },
    metrics,
    error: health.error,
  };
}

// ==================== User Operations ====================

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  await withDbErrorHandling(async () => {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod", "passwordHash"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  }, 'upsertUser', 'users');
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;

  // Validate openId to prevent queries with undefined or malformed values
  if (!openId || openId.includes('undefined') || openId.includes('null')) {
    console.warn(`[Database] Invalid openId detected: ${openId}`);
    return undefined;
  }

  return withDbErrorHandling(async () => {
    const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
    return result.length > 0 ? result[0] : undefined;
  }, 'getUserByOpenId', 'users').catch(() => undefined);
}

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  return withDbErrorHandling(async () => {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result.length > 0 ? result[0] : undefined;
  }, 'getUserById', 'users').catch(() => undefined);
}

export async function getUserByEmail(email: string) {
  const db = await getDb();
  if (!db) return undefined;

  return withDbErrorHandling(async () => {
    const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
    return result.length > 0 ? result[0] : undefined;
  }, 'getUserByEmail', 'users').catch(() => undefined);
}

export async function updateUser2FA(userId: number, enabled: boolean, secret?: string) {
  const db = await getDb();
  if (!db) return;

  await withDbErrorHandling(async () => {
    await db.update(users)
      .set({ 
        twoFactorEnabled: enabled, 
        twoFactorSecret: secret || null 
      })
      .where(eq(users.id, userId));
  }, 'updateUser2FA', 'users');
}

export async function acceptTermsOfService(userId: number, version: string = "1.0") {
  const db = await getDb();
  if (!db) return;

  await withDbErrorHandling(async () => {
    await db.update(users)
      .set({ 
        tosAcceptedAt: new Date(),
        tosVersion: version
      })
      .where(eq(users.id, userId));
  }, 'acceptTermsOfService', 'users');
}

export async function hasAcceptedTos(userId: number): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;

  return withDbErrorHandling(async () => {
    const result = await db.select({ tosAcceptedAt: users.tosAcceptedAt })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    
    return result.length > 0 && result[0].tosAcceptedAt !== null;
  }, 'hasAcceptedTos', 'users').catch(() => false);
}

// ==================== Tradovate Account Operations ====================

export async function createTradovateAccount(account: InsertTradovateAccount): Promise<number> {
  const db = await requireDb();

  return withDbErrorHandling(async () => {
    // Check if account already exists for this user
    const existing = await db.select()
      .from(tradovateAccounts)
      .where(
        and(
          eq(tradovateAccounts.userId, account.userId),
          eq(tradovateAccounts.tradovateAccountId, account.tradovateAccountId)
        )
      )
      .limit(1);

    if (existing.length > 0) {
      // Update existing account
      await db.update(tradovateAccounts)
        .set({
          encryptedAccessToken: account.encryptedAccessToken,
          encryptedMdAccessToken: account.encryptedMdAccessToken,
          tokenExpiresAt: account.tokenExpiresAt,
          encryptionKeyId: account.encryptionKeyId,
          isActive: account.isActive,
          connectionStatus: account.connectionStatus,
          lastConnected: account.lastConnected,
        })
        .where(eq(tradovateAccounts.id, existing[0].id));
      return existing[0].id;
    }

    // Insert new account
    const result = await db.insert(tradovateAccounts).values(account);
    return result[0].insertId;
  }, 'createTradovateAccount', 'tradovate_accounts');
}

export async function getTradovateAccountsByUser(userId: number): Promise<TradovateAccount[]> {
  const db = await getDb();
  if (!db) return [];

  return withDbErrorHandlingArray(async () => {
    return await db.select()
      .from(tradovateAccounts)
      .where(eq(tradovateAccounts.userId, userId));
  }, 'getTradovateAccountsByUser', 'tradovate_accounts');
}

export async function getTradovateAccountById(id: number): Promise<TradovateAccount | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  return withDbErrorHandling(async () => {
    const result = await db.select()
      .from(tradovateAccounts)
      .where(eq(tradovateAccounts.id, id))
      .limit(1);
    return result[0];
  }, 'getTradovateAccountById', 'tradovate_accounts').catch(() => undefined);
}

export async function updateTradovateAccountTokens(
  id: number, 
  encryptedAccessToken: string,
  encryptedMdAccessToken: string | null,
  tokenExpiresAt: Date
) {
  const db = await getDb();
  if (!db) return;

  await withDbErrorHandling(async () => {
    await db.update(tradovateAccounts)
      .set({
        encryptedAccessToken,
        encryptedMdAccessToken,
        tokenExpiresAt,
        connectionStatus: 'connected',
        lastConnected: new Date(),
      })
      .where(eq(tradovateAccounts.id, id));
  }, 'updateTradovateAccountTokens', 'tradovate_accounts');
}

export async function deleteTradovateAccount(id: number, userId: number) {
  const db = await getDb();
  if (!db) return;

  await withDbErrorHandling(async () => {
    await db.delete(tradovateAccounts)
      .where(and(
        eq(tradovateAccounts.id, id),
        eq(tradovateAccounts.userId, userId)
      ));
  }, 'deleteTradovateAccount', 'tradovate_accounts');
}

// ==================== Webhook Operations ====================

export async function createWebhook(webhook: InsertWebhook): Promise<number> {
  const db = await requireDb();

  return withDbErrorHandling(async () => {
    const result = await db.insert(webhooks).values(webhook);
    return result[0].insertId;
  }, 'createWebhook', 'webhooks');
}

export async function getWebhooksByUser(userId: number): Promise<Webhook[]> {
  const db = await getDb();
  if (!db) return [];

  return withDbErrorHandlingArray(async () => {
    return await db.select()
      .from(webhooks)
      .where(eq(webhooks.userId, userId));
  }, 'getWebhooksByUser', 'webhooks');
}

export async function getWebhookByToken(token: string): Promise<Webhook | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select()
    .from(webhooks)
    .where(eq(webhooks.webhookToken, token))
    .limit(1);
  return result[0];
}

export async function getWebhookById(id: number): Promise<Webhook | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select()
    .from(webhooks)
    .where(eq(webhooks.id, id))
    .limit(1);
  return result[0];
}

export async function updateWebhook(id: number, userId: number, updates: Partial<InsertWebhook>) {
  const db = await getDb();
  if (!db) return;

  await db.update(webhooks)
    .set(updates)
    .where(and(eq(webhooks.id, id), eq(webhooks.userId, userId)));
}

export async function deleteWebhook(id: number, userId: number) {
  const db = await getDb();
  if (!db) return;

  await db.delete(webhooks)
    .where(and(eq(webhooks.id, id), eq(webhooks.userId, userId)));
}

export async function incrementWebhookStats(id: number, success: boolean) {
  const db = await getDb();
  if (!db) return;

  const webhook = await getWebhookById(id);
  if (!webhook) return;

  await db.update(webhooks)
    .set({
      totalExecutions: (webhook.totalExecutions || 0) + 1,
      successfulExecutions: success 
        ? (webhook.successfulExecutions || 0) + 1 
        : webhook.successfulExecutions,
      failedExecutions: !success 
        ? (webhook.failedExecutions || 0) + 1 
        : webhook.failedExecutions,
      lastExecutedAt: new Date(),
    })
    .where(eq(webhooks.id, id));
}

// ==================== Trade Execution Operations ====================

export async function createTradeExecution(execution: InsertTradeExecution): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(tradeExecutions).values(execution);
  return result[0].insertId;
}

export async function getTradeExecutionsByUser(userId: number, limit: number = 50): Promise<TradeExecution[]> {
  const db = await getDb();
  if (!db) return [];

  return await db.select()
    .from(tradeExecutions)
    .where(eq(tradeExecutions.userId, userId))
    .orderBy(desc(tradeExecutions.createdAt))
    .limit(limit);
}

export async function getTradeExecutionsByWebhook(webhookId: number, limit: number = 50): Promise<TradeExecution[]> {
  const db = await getDb();
  if (!db) return [];

  return await db.select()
    .from(tradeExecutions)
    .where(eq(tradeExecutions.webhookId, webhookId))
    .orderBy(desc(tradeExecutions.createdAt))
    .limit(limit);
}

export async function updateTradeExecutionStatus(
  id: number,
  status: 'pending' | 'sent' | 'filled' | 'rejected' | 'error',
  orderId?: number,
  errorMessage?: string
) {
  const db = await getDb();
  if (!db) return;

  await db.update(tradeExecutions)
    .set({
      executionStatus: status,
      tradovateOrderId: orderId,
      errorMessage,
      completedAt: ['filled', 'rejected', 'error'].includes(status) ? new Date() : undefined,
    })
    .where(eq(tradeExecutions.id, id));
}

// ==================== IP Whitelist Operations ====================

export async function createIpWhitelist(entry: InsertIpWhitelist): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(ipWhitelist).values(entry);
  return result[0].insertId;
}

export async function getIpWhitelistByUser(userId: number): Promise<IpWhitelist[]> {
  const db = await getDb();
  if (!db) return [];

  return await db.select()
    .from(ipWhitelist)
    .where(eq(ipWhitelist.userId, userId));
}

export async function deleteIpWhitelist(id: number, userId: number) {
  const db = await getDb();
  if (!db) return;

  await db.delete(ipWhitelist)
    .where(and(eq(ipWhitelist.id, id), eq(ipWhitelist.userId, userId)));
}

// ==================== Trusted Device Operations ====================

export async function createTrustedDevice(device: InsertTrustedDevice): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(trustedDevices).values(device);
  return result[0].insertId;
}

export async function getTrustedDevicesByUser(userId: number): Promise<TrustedDevice[]> {
  const db = await getDb();
  if (!db) return [];

  return await db.select()
    .from(trustedDevices)
    .where(and(
      eq(trustedDevices.userId, userId),
      eq(trustedDevices.isActive, true)
    ));
}

export async function findTrustedDevice(userId: number, fingerprint: string): Promise<TrustedDevice | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select()
    .from(trustedDevices)
    .where(and(
      eq(trustedDevices.userId, userId),
      eq(trustedDevices.deviceFingerprint, fingerprint),
      eq(trustedDevices.isActive, true)
    ))
    .limit(1);
  return result[0];
}

export async function updateTrustedDeviceLastUsed(id: number) {
  const db = await getDb();
  if (!db) return;

  await db.update(trustedDevices)
    .set({ lastUsed: new Date() })
    .where(eq(trustedDevices.id, id));
}

export async function deactivateTrustedDevice(id: number, userId: number) {
  const db = await getDb();
  if (!db) return;

  await db.update(trustedDevices)
    .set({ isActive: false })
    .where(and(eq(trustedDevices.id, id), eq(trustedDevices.userId, userId)));
}

// ==================== Verification Code Operations ====================

export async function createVerificationCode(code: InsertVerificationCode): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(verificationCodes).values(code);
  return result[0].insertId;
}

export async function getValidVerificationCode(userId: number, code: string, type: 'email' | 'totp' | 'backup') {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select()
    .from(verificationCodes)
    .where(and(
      eq(verificationCodes.userId, userId),
      eq(verificationCodes.code, code),
      eq(verificationCodes.type, type),
      eq(verificationCodes.used, false)
    ))
    .limit(1);
  
  if (result[0] && new Date(result[0].expiresAt) > new Date()) {
    return result[0];
  }
  return undefined;
}

export async function markVerificationCodeUsed(id: number) {
  const db = await getDb();
  if (!db) return;

  await db.update(verificationCodes)
    .set({ used: true })
    .where(eq(verificationCodes.id, id));
}

// ==================== Security Settings Operations ====================

export async function getSecuritySettings(userId: number): Promise<SecuritySettings | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select()
    .from(securitySettings)
    .where(eq(securitySettings.userId, userId))
    .limit(1);
  return result[0];
}

export async function upsertSecuritySettings(userId: number, settings: Partial<InsertSecuritySettings>) {
  const db = await getDb();
  if (!db) return;

  const existing = await getSecuritySettings(userId);
  
  if (existing) {
    await db.update(securitySettings)
      .set(settings)
      .where(eq(securitySettings.userId, userId));
  } else {
    await db.insert(securitySettings).values({ userId, ...settings });
  }
}

// ==================== Audit Log Operations ====================

export async function createAuditLog(log: InsertAuditLog): Promise<void> {
  const db = await getDb();
  if (!db) return;

  try {
    await db.insert(auditLogs).values(log);
  } catch (error) {
    console.error("[Database] Failed to create audit log:", error);
  }
}

export async function getAuditLogsByUser(userId: number, limit: number = 100): Promise<AuditLog[]> {
  const db = await getDb();
  if (!db) return [];

  return await db.select()
    .from(auditLogs)
    .where(eq(auditLogs.userId, userId))
    .orderBy(desc(auditLogs.createdAt))
    .limit(limit);
}

// ==================== Encryption Key Operations ====================

export async function createEncryptionKey(key: InsertEncryptionKey): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(encryptionKeys).values(key);
  return result[0].insertId;
}

export async function getActiveEncryptionKey(purpose: 'encryption' | 'signing'): Promise<EncryptionKey | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select()
    .from(encryptionKeys)
    .where(and(
      eq(encryptionKeys.purpose, purpose),
      eq(encryptionKeys.isActive, true)
    ))
    .orderBy(desc(encryptionKeys.createdAt))
    .limit(1);
  return result[0];
}

export async function getEncryptionKeyById(keyId: string): Promise<EncryptionKey | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select()
    .from(encryptionKeys)
    .where(eq(encryptionKeys.keyId, keyId))
    .limit(1);
  return result[0];
}


// ==================== Risk Settings Operations ====================

export interface RiskSettings {
  id: number;
  userId: number;
  tradovateAccountId: number;
  dailyLossLimit: string | null;
  maxDrawdown: string | null;
  maxPositionSize: number | null;
  killSwitchActive: boolean;
  killSwitchReason: string | null;
  killSwitchActivatedAt: Date | null;
  peakBalance: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface InsertRiskSettings {
  userId: number;
  tradovateAccountId: number;
  dailyLossLimit?: string | null;
  maxDrawdown?: string | null;
  maxPositionSize?: number | null;
  killSwitchActive?: boolean;
  killSwitchReason?: string | null;
  killSwitchActivatedAt?: Date | null;
  peakBalance?: string | null;
}

export async function getRiskSettings(tradovateAccountId: number): Promise<RiskSettings | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const rows = await db
    .select()
    .from(riskSettings)
    .where(eq(riskSettings.tradovateAccountId, tradovateAccountId))
    .limit(1);
  
  return rows.length > 0 ? rows[0] as RiskSettings : undefined;
}

export async function getRiskSettingsByUser(userId: number): Promise<RiskSettings[]> {
  const db = await getDb();
  if (!db) return [];

  const rows = await db
    .select()
    .from(riskSettings)
    .where(eq(riskSettings.userId, userId));
  
  return rows as RiskSettings[];
}

export async function upsertRiskSettings(settings: InsertRiskSettings): Promise<void> {
  const db = await getDb();
  if (!db) return;

  // Check if record exists
  const existing = await db
    .select({ id: riskSettings.id })
    .from(riskSettings)
    .where(eq(riskSettings.tradovateAccountId, settings.tradovateAccountId))
    .limit(1);

  if (existing.length > 0) {
    // Update existing record
    await db
      .update(riskSettings)
      .set({
        dailyLossLimit: settings.dailyLossLimit ?? undefined,
        maxDrawdown: settings.maxDrawdown ?? undefined,
        maxPositionSize: settings.maxPositionSize ?? undefined,
        killSwitchActive: settings.killSwitchActive ?? false,
        killSwitchReason: settings.killSwitchReason ?? null,
        killSwitchActivatedAt: settings.killSwitchActivatedAt ?? null,
        peakBalance: settings.peakBalance ?? undefined,
      })
      .where(eq(riskSettings.tradovateAccountId, settings.tradovateAccountId));
  } else {
    // Insert new record
    await db.insert(riskSettings).values({
      userId: settings.userId,
      tradovateAccountId: settings.tradovateAccountId,
      dailyLossLimit: settings.dailyLossLimit ?? null,
      maxDrawdown: settings.maxDrawdown ?? null,
      maxPositionSize: settings.maxPositionSize ?? null,
      killSwitchActive: settings.killSwitchActive ?? false,
      killSwitchReason: settings.killSwitchReason ?? null,
      killSwitchActivatedAt: settings.killSwitchActivatedAt ?? null,
      peakBalance: settings.peakBalance ?? null,
    });
  }
}

export async function activateKillSwitch(tradovateAccountId: number, reason: string): Promise<void> {
  const db = await getDb();
  if (!db) return;

  await db
    .update(riskSettings)
    .set({
      killSwitchActive: true,
      killSwitchReason: reason,
      killSwitchActivatedAt: new Date(),
    })
    .where(eq(riskSettings.tradovateAccountId, tradovateAccountId));
}

export async function deactivateKillSwitch(tradovateAccountId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;

  await db
    .update(riskSettings)
    .set({
      killSwitchActive: false,
      killSwitchReason: null,
      killSwitchActivatedAt: null,
    })
    .where(eq(riskSettings.tradovateAccountId, tradovateAccountId));
}

export async function updatePeakBalance(tradovateAccountId: number, balance: string): Promise<void> {
  const db = await getDb();
  if (!db) return;

  // Get current peak balance
  const current = await db
    .select({ peakBalance: riskSettings.peakBalance })
    .from(riskSettings)
    .where(eq(riskSettings.tradovateAccountId, tradovateAccountId))
    .limit(1);

  const currentPeak = parseFloat(current[0]?.peakBalance || '0');
  const newBalance = parseFloat(balance);

  // Only update if new balance is higher
  if (newBalance > currentPeak) {
    await db
      .update(riskSettings)
      .set({ peakBalance: balance })
      .where(eq(riskSettings.tradovateAccountId, tradovateAccountId));
  }
}

// ==================== Daily Performance Operations ====================

export interface DailyPerformance {
  id: number;
  userId: number;
  tradovateAccountId: number;
  tradeDate: string;
  startingBalance: string | null;
  endingBalance: string | null;
  realizedPnl: string;
  unrealizedPnl: string;
  totalPnl: string;
  tradesExecuted: number;
  winningTrades: number;
  losingTrades: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface InsertDailyPerformance {
  userId: number;
  tradovateAccountId: number;
  tradeDate: string;
  startingBalance?: string | null;
  endingBalance?: string | null;
  realizedPnl?: string;
  unrealizedPnl?: string;
  totalPnl?: string;
  tradesExecuted?: number;
  winningTrades?: number;
  losingTrades?: number;
}

export async function getDailyPerformance(tradovateAccountId: number, date: string): Promise<DailyPerformance | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const rows = await db
    .select()
    .from(dailyPerformance)
    .where(and(
      eq(dailyPerformance.tradovateAccountId, tradovateAccountId),
      eq(dailyPerformance.tradeDate, date)
    ))
    .limit(1);
  
  return rows.length > 0 ? rows[0] as DailyPerformance : undefined;
}

export async function getDailyPerformanceHistory(tradovateAccountId: number, limit: number = 30): Promise<DailyPerformance[]> {
  const db = await getDb();
  if (!db) return [];

  const rows = await db
    .select()
    .from(dailyPerformance)
    .where(eq(dailyPerformance.tradovateAccountId, tradovateAccountId))
    .orderBy(desc(dailyPerformance.tradeDate))
    .limit(limit);
  
  return rows as DailyPerformance[];
}

export async function getDailyPerformanceByUser(userId: number, limit: number = 90): Promise<DailyPerformance[]> {
  const db = await getDb();
  if (!db) return [];

  const rows = await db
    .select()
    .from(dailyPerformance)
    .where(eq(dailyPerformance.userId, userId))
    .orderBy(desc(dailyPerformance.tradeDate))
    .limit(limit);
  
  return rows as DailyPerformance[];
}

export async function upsertDailyPerformance(perf: InsertDailyPerformance): Promise<void> {
  const db = await getDb();
  if (!db) return;

  // Check if record exists
  const existing = await db
    .select({ id: dailyPerformance.id })
    .from(dailyPerformance)
    .where(and(
      eq(dailyPerformance.tradovateAccountId, perf.tradovateAccountId),
      eq(dailyPerformance.tradeDate, perf.tradeDate)
    ))
    .limit(1);

  if (existing.length > 0) {
    // Update existing record
    await db
      .update(dailyPerformance)
      .set({
        endingBalance: perf.endingBalance ?? null,
        realizedPnl: perf.realizedPnl ?? '0',
        unrealizedPnl: perf.unrealizedPnl ?? '0',
        totalPnl: perf.totalPnl ?? '0',
        tradesExecuted: perf.tradesExecuted ?? 0,
        winningTrades: perf.winningTrades ?? 0,
        losingTrades: perf.losingTrades ?? 0,
      })
      .where(and(
        eq(dailyPerformance.tradovateAccountId, perf.tradovateAccountId),
        eq(dailyPerformance.tradeDate, perf.tradeDate)
      ));
  } else {
    // Insert new record
    await db.insert(dailyPerformance).values({
      userId: perf.userId,
      tradovateAccountId: perf.tradovateAccountId,
      tradeDate: perf.tradeDate,
      startingBalance: perf.startingBalance ?? null,
      endingBalance: perf.endingBalance ?? null,
      realizedPnl: perf.realizedPnl ?? '0',
      unrealizedPnl: perf.unrealizedPnl ?? '0',
      totalPnl: perf.totalPnl ?? '0',
      tradesExecuted: perf.tradesExecuted ?? 0,
      winningTrades: perf.winningTrades ?? 0,
      losingTrades: perf.losingTrades ?? 0,
    });
  }
}

export async function incrementDailyTradeCount(tradovateAccountId: number, date: string, isWin: boolean): Promise<void> {
  const db = await getDb();
  if (!db) return;

  // Get current values
  const current = await db
    .select({
      tradesExecuted: dailyPerformance.tradesExecuted,
      winningTrades: dailyPerformance.winningTrades,
      losingTrades: dailyPerformance.losingTrades,
    })
    .from(dailyPerformance)
    .where(and(
      eq(dailyPerformance.tradovateAccountId, tradovateAccountId),
      eq(dailyPerformance.tradeDate, date)
    ))
    .limit(1);

  if (current.length > 0) {
    await db
      .update(dailyPerformance)
      .set({
        tradesExecuted: current[0].tradesExecuted + 1,
        winningTrades: current[0].winningTrades + (isWin ? 1 : 0),
        losingTrades: current[0].losingTrades + (isWin ? 0 : 1),
      })
      .where(and(
        eq(dailyPerformance.tradovateAccountId, tradovateAccountId),
        eq(dailyPerformance.tradeDate, date)
      ));
  }
}

// ==================== Analytics Aggregation Operations ====================

export interface PerformanceStats {
  totalPnl: number;
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;
  avgDailyPnl: number;
  maxDrawdown: number;
  profitableDays: number;
  totalDays: number;
  consistencyScore: number;
  bestDay: { date: string; pnl: number } | null;
  worstDay: { date: string; pnl: number } | null;
}

export async function getPerformanceStats(userId: number, tradovateAccountId?: number): Promise<PerformanceStats> {
  const db = await getDb();
  if (!db) {
    return {
      totalPnl: 0, totalTrades: 0, winningTrades: 0, losingTrades: 0,
      winRate: 0, avgDailyPnl: 0, maxDrawdown: 0, profitableDays: 0,
      totalDays: 0, consistencyScore: 0, bestDay: null, worstDay: null
    };
  }

  // Build query with optional tradovateAccountId filter
  const whereConditions = tradovateAccountId
    ? and(eq(dailyPerformance.userId, userId), eq(dailyPerformance.tradovateAccountId, tradovateAccountId))
    : eq(dailyPerformance.userId, userId);

  const rows = await db
    .select()
    .from(dailyPerformance)
    .where(whereConditions)
    .orderBy(dailyPerformance.tradeDate);

  if (rows.length === 0) {
    return {
      totalPnl: 0, totalTrades: 0, winningTrades: 0, losingTrades: 0,
      winRate: 0, avgDailyPnl: 0, maxDrawdown: 0, profitableDays: 0,
      totalDays: 0, consistencyScore: 0, bestDay: null, worstDay: null
    };
  }

  let totalPnl = 0;
  let totalTrades = 0;
  let winningTrades = 0;
  let losingTrades = 0;
  let profitableDays = 0;
  let bestDay: { date: string; pnl: number } | null = null;
  let worstDay: { date: string; pnl: number } | null = null;
  const dailyPnls: number[] = [];

  // Calculate max drawdown
  let peak = 0;
  let maxDrawdown = 0;
  let runningTotal = 0;

  for (const row of rows) {
    const pnl = parseFloat(row.totalPnl) || 0;
    totalPnl += pnl;
    totalTrades += row.tradesExecuted || 0;
    winningTrades += row.winningTrades || 0;
    losingTrades += row.losingTrades || 0;
    dailyPnls.push(pnl);

    if (pnl > 0) profitableDays++;

    if (!bestDay || pnl > bestDay.pnl) {
      bestDay = { date: row.tradeDate, pnl };
    }
    if (!worstDay || pnl < worstDay.pnl) {
      worstDay = { date: row.tradeDate, pnl };
    }

    // Drawdown calculation
    runningTotal += pnl;
    if (runningTotal > peak) peak = runningTotal;
    const drawdown = peak - runningTotal;
    if (drawdown > maxDrawdown) maxDrawdown = drawdown;
  }

  const totalDays = rows.length;
  const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0;
  const avgDailyPnl = totalDays > 0 ? totalPnl / totalDays : 0;

  // Calculate consistency score (based on standard deviation of daily returns)
  const mean = avgDailyPnl;
  const variance = dailyPnls.reduce((sum, pnl) => sum + Math.pow(pnl - mean, 2), 0) / totalDays;
  const stdDev = Math.sqrt(variance);
  // Consistency score: lower std dev = higher consistency (0-100 scale)
  const consistencyScore = Math.max(0, Math.min(100, 100 - (stdDev / (Math.abs(mean) + 1)) * 10));

  return {
    totalPnl,
    totalTrades,
    winningTrades,
    losingTrades,
    winRate,
    avgDailyPnl,
    maxDrawdown,
    profitableDays,
    totalDays,
    consistencyScore,
    bestDay,
    worstDay
  };
}


// ==================== Subscription Operations ====================

import { subscriptions, InsertSubscription, Subscription, payments, InsertPayment, Payment } from "../drizzle/schema";

export async function getSubscriptionByUser(userId: number): Promise<Subscription | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  try {
    const result = await db.select()
      .from(subscriptions)
      .where(eq(subscriptions.userId, userId))
      .limit(1);
    return result[0];
  } catch (error: any) {
    // Table might not exist yet
    console.error('getSubscriptionByUser error:', error.message);
    return undefined;
  }
}

export async function getSubscriptionByStripeCustomerId(customerId: string): Promise<Subscription | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select()
    .from(subscriptions)
    .where(eq(subscriptions.stripeCustomerId, customerId))
    .limit(1);
  return result[0];
}

export async function getSubscriptionByStripeSubscriptionId(subscriptionId: string): Promise<Subscription | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select()
    .from(subscriptions)
    .where(eq(subscriptions.stripeSubscriptionId, subscriptionId))
    .limit(1);
  return result[0];
}

export async function createSubscription(subscription: InsertSubscription): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(subscriptions).values(subscription);
  return result[0].insertId;
}

export async function updateSubscription(id: number, updates: Partial<InsertSubscription>) {
  const db = await getDb();
  if (!db) return;

  await db.update(subscriptions)
    .set(updates)
    .where(eq(subscriptions.id, id));
}

export async function upsertSubscription(userId: number, data: Partial<InsertSubscription>) {
  const db = await getDb();
  if (!db) return;

  const existing = await getSubscriptionByUser(userId);
  
  if (existing) {
    await updateSubscription(existing.id, data);
    return existing.id;
  } else {
    return await createSubscription({ userId, ...data } as InsertSubscription);
  }
}

// ==================== Payment Operations ====================

export async function getPaymentsByUser(userId: number, limit: number = 20): Promise<Payment[]> {
  const db = await getDb();
  if (!db) return [];

  return await db.select()
    .from(payments)
    .where(eq(payments.userId, userId))
    .orderBy(desc(payments.createdAt))
    .limit(limit);
}

export async function createPayment(payment: InsertPayment): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(payments).values(payment);
  return result[0].insertId;
}

// ==================== Subscription Check for Paywall ====================

export async function hasActiveSubscription(userId: number): Promise<boolean> {
  const subscription = await getSubscriptionByUser(userId);
  return subscription?.status === 'active' || subscription?.status === 'trialing';
}


// ==================== Journal Feature - Trade Fills ====================

export async function createTradeFill(fill: InsertTradeFill): Promise<TradeFill> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(tradeFills).values(fill);
  const inserted = await db.select().from(tradeFills).where(eq(tradeFills.id, result[0].insertId)).limit(1);
  return inserted[0];
}

export async function getTradeFillByTradovateId(tradovateFillId: number): Promise<TradeFill | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select()
    .from(tradeFills)
    .where(eq(tradeFills.tradovateFillId, tradovateFillId))
    .limit(1);
  return result[0];
}

export async function updateTradeFillByTradovateId(tradovateFillId: number, updates: Partial<InsertTradeFill>) {
  const db = await getDb();
  if (!db) return;

  await db.update(tradeFills)
    .set(updates)
    .where(eq(tradeFills.tradovateFillId, tradovateFillId));
}

export async function getTradeFills(params: {
  userId: number;
  accountId?: number;
  symbol?: string;
  action?: 'buy' | 'sell';
  startDate?: Date;
  endDate?: Date;
  page?: number;
  limit?: number;
}): Promise<TradeFill[]> {
  const db = await getDb();
  if (!db) return [];

  const { userId, accountId, symbol, action, startDate, endDate, page = 1, limit = 20 } = params;
  const offset = (page - 1) * limit;

  const conditions = [eq(tradeFills.userId, userId)];
  if (accountId) conditions.push(eq(tradeFills.tradovateAccountId, accountId));
  if (symbol) conditions.push(eq(tradeFills.symbol, symbol));
  if (action) conditions.push(eq(tradeFills.action, action));
  if (startDate) conditions.push(gte(tradeFills.fillTime, startDate));
  if (endDate) conditions.push(lte(tradeFills.fillTime, endDate));

  return await db.select()
    .from(tradeFills)
    .where(and(...conditions))
    .orderBy(desc(tradeFills.fillTime))
    .limit(limit)
    .offset(offset);
}

export async function countTradeFills(params: {
  userId: number;
  accountId?: number;
  symbol?: string;
  action?: 'buy' | 'sell';
  startDate?: Date;
  endDate?: Date;
}): Promise<number> {
  const db = await getDb();
  if (!db) return 0;

  const { userId, accountId, symbol, action, startDate, endDate } = params;
  const conditions = [eq(tradeFills.userId, userId)];
  if (accountId) conditions.push(eq(tradeFills.tradovateAccountId, accountId));
  if (symbol) conditions.push(eq(tradeFills.symbol, symbol));
  if (action) conditions.push(eq(tradeFills.action, action));
  if (startDate) conditions.push(gte(tradeFills.fillTime, startDate));
  if (endDate) conditions.push(lte(tradeFills.fillTime, endDate));

  const result = await db.select({ count: count() })
    .from(tradeFills)
    .where(and(...conditions));
  return result[0]?.count || 0;
}

// ==================== Journal Feature - Position History ====================

export async function createPositionHistory(position: InsertPositionHistory): Promise<PositionHistory> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(positionHistory).values(position);
  const inserted = await db.select().from(positionHistory).where(eq(positionHistory.id, result[0].insertId)).limit(1);
  return inserted[0];
}

export async function getPositionHistoryById(id: number): Promise<PositionHistory | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select()
    .from(positionHistory)
    .where(eq(positionHistory.id, id))
    .limit(1);
  return result[0];
}

export async function updatePositionHistory(id: number, updates: Partial<InsertPositionHistory>) {
  const db = await getDb();
  if (!db) return;

  await db.update(positionHistory)
    .set(updates)
    .where(eq(positionHistory.id, id));
}

export async function getOpenPosition(accountId: number, symbol: string): Promise<PositionHistory | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select()
    .from(positionHistory)
    .where(and(
      eq(positionHistory.tradovateAccountId, accountId),
      eq(positionHistory.symbol, symbol),
      eq(positionHistory.status, 'open')
    ))
    .limit(1);
  return result[0];
}

export async function getOpenPositions(accountId: number): Promise<PositionHistory[]> {
  const db = await getDb();
  if (!db) return [];

  return await db.select()
    .from(positionHistory)
    .where(and(
      eq(positionHistory.tradovateAccountId, accountId),
      eq(positionHistory.status, 'open')
    ));
}

export async function getClosedPositionsForPeriod(
  userId: number,
  startDate: Date,
  endDate: Date,
  accountId?: number
): Promise<PositionHistory[]> {
  const db = await getDb();
  if (!db) return [];

  const conditions = [
    eq(positionHistory.userId, userId),
    eq(positionHistory.status, 'closed'),
    gte(positionHistory.exitTime, startDate),
    lte(positionHistory.exitTime, endDate),
  ];
  if (accountId) conditions.push(eq(positionHistory.tradovateAccountId, accountId));

  return await db.select()
    .from(positionHistory)
    .where(and(...conditions))
    .orderBy(desc(positionHistory.exitTime));
}

export async function getClosedPositionsWithoutJournalEntries(): Promise<PositionHistory[]> {
  const db = await getDb();
  if (!db) return [];

  // Get closed positions that don't have journal entries using left join
  const rows = await db
    .select({
      id: positionHistory.id,
      userId: positionHistory.userId,
      tradovateAccountId: positionHistory.tradovateAccountId,
      symbol: positionHistory.symbol,
      direction: positionHistory.direction,
      entryPrice: positionHistory.entryPrice,
      exitPrice: positionHistory.exitPrice,
      quantity: positionHistory.quantity,
      entryTime: positionHistory.entryTime,
      exitTime: positionHistory.exitTime,
      realizedPnl: positionHistory.realizedPnl,
      fees: positionHistory.fees,
      status: positionHistory.status,
      entryOrderIds: positionHistory.entryOrderIds,
      exitOrderIds: positionHistory.exitOrderIds,
      tradovatePositionId: positionHistory.tradovatePositionId,
      createdAt: positionHistory.createdAt,
      updatedAt: positionHistory.updatedAt,
      journalEntryId: journalEntries.id,
    })
    .from(positionHistory)
    .leftJoin(journalEntries, eq(journalEntries.positionHistoryId, positionHistory.id))
    .where(and(
      eq(positionHistory.status, 'closed'),
      isNull(journalEntries.id)
    ))
    .orderBy(desc(positionHistory.exitTime))
    .limit(50);
  
  // Remove the journalEntryId field from results
  return rows.map(({ journalEntryId, ...rest }) => rest as PositionHistory);
}

export async function getPositionHistory(params: {
  userId: number;
  accountId?: number;
  symbol?: string;
  direction?: 'long' | 'short';
  status?: 'open' | 'closed' | 'partial';
  startDate?: Date;
  endDate?: Date;
  page?: number;
  limit?: number;
}): Promise<PositionHistory[]> {
  const db = await getDb();
  if (!db) return [];

  const { userId, accountId, symbol, direction, status, startDate, endDate, page = 1, limit = 20 } = params;
  const offset = (page - 1) * limit;

  const conditions = [eq(positionHistory.userId, userId)];
  if (accountId) conditions.push(eq(positionHistory.tradovateAccountId, accountId));
  if (symbol) conditions.push(eq(positionHistory.symbol, symbol));
  if (direction) conditions.push(eq(positionHistory.direction, direction));
  if (status) conditions.push(eq(positionHistory.status, status));
  if (startDate) conditions.push(gte(positionHistory.entryTime, startDate));
  if (endDate) conditions.push(lte(positionHistory.entryTime, endDate));

  return await db.select()
    .from(positionHistory)
    .where(and(...conditions))
    .orderBy(desc(positionHistory.entryTime))
    .limit(limit)
    .offset(offset);
}

export async function countPositionHistory(params: {
  userId: number;
  accountId?: number;
  symbol?: string;
  direction?: 'long' | 'short';
  status?: 'open' | 'closed' | 'partial';
  startDate?: Date;
  endDate?: Date;
}): Promise<number> {
  const db = await getDb();
  if (!db) return 0;

  const { userId, accountId, symbol, direction, status, startDate, endDate } = params;
  const conditions = [eq(positionHistory.userId, userId)];
  if (accountId) conditions.push(eq(positionHistory.tradovateAccountId, accountId));
  if (symbol) conditions.push(eq(positionHistory.symbol, symbol));
  if (direction) conditions.push(eq(positionHistory.direction, direction));
  if (status) conditions.push(eq(positionHistory.status, status));
  if (startDate) conditions.push(gte(positionHistory.entryTime, startDate));
  if (endDate) conditions.push(lte(positionHistory.entryTime, endDate));

  const result = await db.select({ count: count() })
    .from(positionHistory)
    .where(and(...conditions));
  return result[0]?.count || 0;
}

// ==================== Journal Feature - Journal Entries ====================

export async function createJournalEntry(entry: InsertJournalEntry): Promise<JournalEntry> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(journalEntries).values(entry);
  const inserted = await db.select().from(journalEntries).where(eq(journalEntries.id, result[0].insertId)).limit(1);
  return inserted[0];
}

export async function getJournalEntryById(id: number): Promise<JournalEntry | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select()
    .from(journalEntries)
    .where(eq(journalEntries.id, id))
    .limit(1);
  return result[0];
}

export async function getJournalEntryByPositionId(positionHistoryId: number): Promise<JournalEntry | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select()
    .from(journalEntries)
    .where(eq(journalEntries.positionHistoryId, positionHistoryId))
    .limit(1);
  return result[0];
}

export async function updateJournalEntry(id: number, updates: Partial<InsertJournalEntry>) {
  const db = await getDb();
  if (!db) return;

  await db.update(journalEntries)
    .set(updates)
    .where(eq(journalEntries.id, id));
}

export async function getJournalEntries(params: {
  userId: number;
  accountId?: number;
  symbol?: string;
  direction?: 'long' | 'short';
  sentiment?: 'positive' | 'negative' | 'neutral';
  isReviewed?: boolean;
  isFavorite?: boolean;
  strategyName?: string;
  startDate?: Date;
  endDate?: Date;
  page?: number;
  limit?: number;
  sortBy?: 'entryTime' | 'pnl' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}): Promise<JournalEntry[]> {
  const db = await getDb();
  if (!db) return [];

  const { userId, accountId, symbol, direction, sentiment, isReviewed, isFavorite, strategyName, startDate, endDate, page = 1, limit = 20, sortBy = 'entryTime', sortOrder = 'desc' } = params;
  const offset = (page - 1) * limit;

  const conditions = [eq(journalEntries.userId, userId)];
  if (accountId) conditions.push(eq(journalEntries.tradovateAccountId, accountId));
  if (symbol) conditions.push(eq(journalEntries.symbol, symbol));
  if (direction) conditions.push(eq(journalEntries.direction, direction));
  if (sentiment) conditions.push(eq(journalEntries.aiSentiment, sentiment));
  if (isReviewed !== undefined) conditions.push(eq(journalEntries.isReviewed, isReviewed));
  if (isFavorite !== undefined) conditions.push(eq(journalEntries.isFavorite, isFavorite));
  if (strategyName) conditions.push(eq(journalEntries.strategyName, strategyName));
  if (startDate) conditions.push(gte(journalEntries.entryTime, startDate));
  if (endDate) conditions.push(lte(journalEntries.entryTime, endDate));

  const orderColumn = sortBy === 'pnl' ? journalEntries.pnl : sortBy === 'createdAt' ? journalEntries.createdAt : journalEntries.entryTime;
  const order = sortOrder === 'asc' ? orderColumn : desc(orderColumn);

  return await db.select()
    .from(journalEntries)
    .where(and(...conditions))
    .orderBy(order)
    .limit(limit)
    .offset(offset);
}

export async function countJournalEntries(params: {
  userId: number;
  accountId?: number;
  symbol?: string;
  direction?: 'long' | 'short';
  sentiment?: 'positive' | 'negative' | 'neutral';
  isReviewed?: boolean;
  isFavorite?: boolean;
  strategyName?: string;
  startDate?: Date;
  endDate?: Date;
}): Promise<number> {
  const db = await getDb();
  if (!db) return 0;

  const { userId, accountId, symbol, direction, sentiment, isReviewed, isFavorite, strategyName, startDate, endDate } = params;
  const conditions = [eq(journalEntries.userId, userId)];
  if (accountId) conditions.push(eq(journalEntries.tradovateAccountId, accountId));
  if (symbol) conditions.push(eq(journalEntries.symbol, symbol));
  if (direction) conditions.push(eq(journalEntries.direction, direction));
  if (sentiment) conditions.push(eq(journalEntries.aiSentiment, sentiment));
  if (isReviewed !== undefined) conditions.push(eq(journalEntries.isReviewed, isReviewed));
  if (isFavorite !== undefined) conditions.push(eq(journalEntries.isFavorite, isFavorite));
  if (strategyName) conditions.push(eq(journalEntries.strategyName, strategyName));
  if (startDate) conditions.push(gte(journalEntries.entryTime, startDate));
  if (endDate) conditions.push(lte(journalEntries.entryTime, endDate));

  const result = await db.select({ count: count() })
    .from(journalEntries)
    .where(and(...conditions));
  return result[0]?.count || 0;
}

export async function getJournalEntriesForExport(params: {
  userId: number;
  accountId?: number;
  startDate?: Date;
  endDate?: Date;
  includeAiAnalysis?: boolean;
}): Promise<any[]> {
  const db = await getDb();
  if (!db) return [];

  const { userId, accountId, startDate, endDate } = params;
  const conditions = [eq(journalEntries.userId, userId)];
  if (accountId) conditions.push(eq(journalEntries.tradovateAccountId, accountId));
  if (startDate) conditions.push(gte(journalEntries.entryTime, startDate));
  if (endDate) conditions.push(lte(journalEntries.entryTime, endDate));

  return await db.select()
    .from(journalEntries)
    .where(and(...conditions))
    .orderBy(desc(journalEntries.entryTime));
}

// ==================== Journal Feature - Journal Insights ====================

export async function createJournalInsight(insight: InsertJournalInsight): Promise<JournalInsight> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(journalInsights).values(insight);
  const inserted = await db.select().from(journalInsights).where(eq(journalInsights.id, result[0].insertId)).limit(1);
  return inserted[0];
}

export async function getJournalInsightById(id: number): Promise<JournalInsight | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select()
    .from(journalInsights)
    .where(eq(journalInsights.id, id))
    .limit(1);
  return result[0];
}

export async function getJournalInsightForPeriod(
  userId: number,
  periodType: string,
  periodStart: Date,
  accountId?: number
): Promise<JournalInsight | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const conditions = [
    eq(journalInsights.userId, userId),
    eq(journalInsights.periodType, periodType as any),
    eq(journalInsights.periodStart, periodStart),
  ];
  if (accountId) conditions.push(eq(journalInsights.tradovateAccountId, accountId));

  const result = await db.select()
    .from(journalInsights)
    .where(and(...conditions))
    .limit(1);
  return result[0];
}

export async function getJournalInsights(params: {
  userId: number;
  periodType?: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';
  accountId?: number;
  page?: number;
  limit?: number;
}): Promise<JournalInsight[]> {
  const db = await getDb();
  if (!db) return [];

  const { userId, periodType, accountId, page = 1, limit = 20 } = params;
  const offset = (page - 1) * limit;

  const conditions = [eq(journalInsights.userId, userId)];
  if (periodType) conditions.push(eq(journalInsights.periodType, periodType));
  if (accountId) conditions.push(eq(journalInsights.tradovateAccountId, accountId));

  return await db.select()
    .from(journalInsights)
    .where(and(...conditions))
    .orderBy(desc(journalInsights.periodStart))
    .limit(limit)
    .offset(offset);
}

export async function countJournalInsights(params: {
  userId: number;
  periodType?: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';
  accountId?: number;
}): Promise<number> {
  const db = await getDb();
  if (!db) return 0;

  const { userId, periodType, accountId } = params;
  const conditions = [eq(journalInsights.userId, userId)];
  if (periodType) conditions.push(eq(journalInsights.periodType, periodType));
  if (accountId) conditions.push(eq(journalInsights.tradovateAccountId, accountId));

  const result = await db.select({ count: count() })
    .from(journalInsights)
    .where(and(...conditions));
  return result[0]?.count || 0;
}

// ==================== Journal Feature - WebSocket Sync State ====================

export async function upsertWebsocketSyncState(state: InsertWebsocketSyncState): Promise<void> {
  const db = await getDb();
  if (!db) return;

  const existing = await db.select()
    .from(websocketSyncState)
    .where(eq(websocketSyncState.tradovateAccountId, state.tradovateAccountId))
    .limit(1);

  if (existing.length > 0) {
    await db.update(websocketSyncState)
      .set(state)
      .where(eq(websocketSyncState.tradovateAccountId, state.tradovateAccountId));
  } else {
    await db.insert(websocketSyncState).values(state);
  }
}

export async function getWebsocketSyncState(accountId: number): Promise<WebsocketSyncState | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select()
    .from(websocketSyncState)
    .where(eq(websocketSyncState.tradovateAccountId, accountId))
    .limit(1);
  return result[0];
}

export async function updateWebsocketSyncState(accountId: number, updates: Partial<InsertWebsocketSyncState>) {
  const db = await getDb();
  if (!db) return;

  await db.update(websocketSyncState)
    .set(updates)
    .where(eq(websocketSyncState.tradovateAccountId, accountId));
}

// ==================== Journal Feature - Helper Queries ====================

export async function getActiveTradovateAccounts(): Promise<TradovateAccount[]> {
  const db = await getDb();
  if (!db) return [];

  return await db.select()
    .from(tradovateAccounts)
    .where(eq(tradovateAccounts.isActive, true));
}

export async function getUserTradovateAccounts(userId: number): Promise<TradovateAccount[]> {
  const db = await getDb();
  if (!db) return [];

  return await db.select()
    .from(tradovateAccounts)
    .where(eq(tradovateAccounts.userId, userId));
}

export async function getTradeExecutionByTradovateOrderId(orderId: number): Promise<TradeExecution | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select()
    .from(tradeExecutions)
    .where(eq(tradeExecutions.tradovateOrderId, orderId))
    .limit(1);
  return result[0];
}

export async function updateTradeExecution(id: number, updates: Partial<InsertTradeExecution>) {
  const db = await getDb();
  if (!db) return;

  await db.update(tradeExecutions)
    .set(updates)
    .where(eq(tradeExecutions.id, id));
}

export async function getUsersWithTrades(): Promise<{ id: number }[]> {
  const db = await getDb();
  if (!db) return [];

  const rows = await db
    .selectDistinct({ id: positionHistory.userId })
    .from(positionHistory)
    .where(eq(positionHistory.status, 'closed'));
  
  return rows;
}

export async function getDistinctSymbols(userId: number): Promise<string[]> {
  const db = await getDb();
  if (!db) return [];

  const rows = await db
    .selectDistinct({ symbol: journalEntries.symbol })
    .from(journalEntries)
    .where(eq(journalEntries.userId, userId))
    .orderBy(journalEntries.symbol);
  
  return rows.map(r => r.symbol);
}

export async function getDistinctStrategies(userId: number): Promise<string[]> {
  const db = await getDb();
  if (!db) return [];

  const rows = await db
    .selectDistinct({ strategyName: journalEntries.strategyName })
    .from(journalEntries)
    .where(and(
      eq(journalEntries.userId, userId),
      sql`${journalEntries.strategyName} IS NOT NULL`
    ))
    .orderBy(journalEntries.strategyName);
  
  return rows.map(r => r.strategyName).filter((s): s is string => s !== null);
}

export async function getPerformanceSummary(params: {
  userId: number;
  accountId?: number;
  startDate?: Date;
  endDate?: Date;
}): Promise<{
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;
  totalPnl: number;
  averagePnl: number;
  profitFactor: number;
}> {
  const db = await getDb();
  if (!db) return { totalTrades: 0, winningTrades: 0, losingTrades: 0, winRate: 0, totalPnl: 0, averagePnl: 0, profitFactor: 0 };

  const { userId, accountId, startDate, endDate } = params;
  
  let query = sql`
    SELECT 
      COUNT(*) as totalTrades,
      SUM(CASE WHEN CAST(realizedPnl AS DECIMAL(20,2)) > 0 THEN 1 ELSE 0 END) as winningTrades,
      SUM(CASE WHEN CAST(realizedPnl AS DECIMAL(20,2)) < 0 THEN 1 ELSE 0 END) as losingTrades,
      SUM(CAST(realizedPnl AS DECIMAL(20,2))) as totalPnl,
      AVG(CAST(realizedPnl AS DECIMAL(20,2))) as averagePnl,
      SUM(CASE WHEN CAST(realizedPnl AS DECIMAL(20,2)) > 0 THEN CAST(realizedPnl AS DECIMAL(20,2)) ELSE 0 END) as grossProfit,
      ABS(SUM(CASE WHEN CAST(realizedPnl AS DECIMAL(20,2)) < 0 THEN CAST(realizedPnl AS DECIMAL(20,2)) ELSE 0 END)) as grossLoss
    FROM position_history
    WHERE userId = ${userId} AND status = 'closed'
  `;

  if (accountId) {
    query = sql`${query} AND tradovateAccountId = ${accountId}`;
  }
  if (startDate) {
    query = sql`${query} AND exitTime >= ${startDate}`;
  }
  if (endDate) {
    query = sql`${query} AND exitTime <= ${endDate}`;
  }

  const result = await db.execute(query);
  const row = (result[0] as any[])?.[0] || {};

  const totalTrades = Number(row.totalTrades) || 0;
  const winningTrades = Number(row.winningTrades) || 0;
  const losingTrades = Number(row.losingTrades) || 0;
  const totalPnl = Number(row.totalPnl) || 0;
  const averagePnl = Number(row.averagePnl) || 0;
  const grossProfit = Number(row.grossProfit) || 0;
  const grossLoss = Number(row.grossLoss) || 0;
  const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0;
  const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : (grossProfit > 0 ? Infinity : 0);

  return { totalTrades, winningTrades, losingTrades, winRate, totalPnl, averagePnl, profitFactor };
}

export async function getJournalStats(params: {
  userId: number;
  accountId?: number;
  startDate?: Date;
  endDate?: Date;
}): Promise<{
  totalEntries: number;
  reviewedEntries: number;
  favoriteEntries: number;
  averageRating: number;
}> {
  const db = await getDb();
  if (!db) return { totalEntries: 0, reviewedEntries: 0, favoriteEntries: 0, averageRating: 0 };

  const { userId, accountId, startDate, endDate } = params;
  
  let query = sql`
    SELECT 
      COUNT(*) as totalEntries,
      SUM(CASE WHEN isReviewed = 1 THEN 1 ELSE 0 END) as reviewedEntries,
      SUM(CASE WHEN isFavorite = 1 THEN 1 ELSE 0 END) as favoriteEntries,
      AVG(userRating) as averageRating
    FROM journal_entries
    WHERE userId = ${userId}
  `;

  if (accountId) {
    query = sql`${query} AND tradovateAccountId = ${accountId}`;
  }
  if (startDate) {
    query = sql`${query} AND entryTime >= ${startDate}`;
  }
  if (endDate) {
    query = sql`${query} AND entryTime <= ${endDate}`;
  }

  const result = await db.execute(query);
  const row = (result[0] as any[])?.[0] || {};

  return {
    totalEntries: Number(row.totalEntries) || 0,
    reviewedEntries: Number(row.reviewedEntries) || 0,
    favoriteEntries: Number(row.favoriteEntries) || 0,
    averageRating: Number(row.averageRating) || 0,
  };
}

// ==================== Journal Feature - Encryption Key Helpers ====================

// Note: getActiveEncryptionKey is already defined above in the encryption keys section

export async function getDecryptedPrivateKey(keyId: string): Promise<string> {
  // This is a placeholder - actual implementation depends on your key management
  // In production, this would decrypt the private key using a master key
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.select()
    .from(encryptionKeys)
    .where(eq(encryptionKeys.keyId, keyId))
    .limit(1);
  
  if (!result[0]) {
    throw new Error(`Encryption key ${keyId} not found`);
  }

  // Return the encrypted private key - actual decryption would happen here
  return result[0].encryptedPrivateKey || '';
}
