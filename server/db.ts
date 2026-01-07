// ====================================================================================
// ADD THESE FUNCTIONS TO YOUR server/db.ts FILE
// ====================================================================================

// First, add to the imports at the top of db.ts:
// import { riskSettings, InsertRiskSettings, RiskSettings } from "../drizzle/schema";

// ==================== Risk Settings Operations ====================

export async function getRiskSettings(userId: number, tradovateAccountId: number): Promise<RiskSettings | null> {
  const db = await getDb();
  if (!db) return null;

  try {
    const results = await db
      .select()
      .from(riskSettings)
      .where(
        and(
          eq(riskSettings.userId, userId),
          eq(riskSettings.tradovateAccountId, tradovateAccountId)
        )
      )
      .limit(1);
    
    return results[0] || null;
  } catch (error) {
    console.error("[Database] Failed to get risk settings:", error);
    return null;
  }
}

export async function upsertRiskSettings(settings: InsertRiskSettings): Promise<void> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert risk settings: database not available");
    return;
  }

  try {
    await db
      .insert(riskSettings)
      .values({
        ...settings,
        updatedAt: new Date(),
      })
      .onDuplicateKeyUpdate({
        set: {
          dailyLossLimit: settings.dailyLossLimit,
          maxDrawdown: settings.maxDrawdown,
          maxPositionSize: settings.maxPositionSize,
          killSwitchActive: settings.killSwitchActive,
          killSwitchReason: settings.killSwitchReason,
          killSwitchActivatedAt: settings.killSwitchActivatedAt,
          peakBalance: settings.peakBalance,
          updatedAt: new Date(),
        },
      });
  } catch (error) {
    console.error("[Database] Failed to upsert risk settings:", error);
    throw error;
  }
}

export async function activateKillSwitch(
  userId: number,
  tradovateAccountId: number,
  reason: string
): Promise<void> {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  try {
    await db
      .update(riskSettings)
      .set({
        killSwitchActive: true,
        killSwitchReason: reason,
        killSwitchActivatedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(riskSettings.userId, userId),
          eq(riskSettings.tradovateAccountId, tradovateAccountId)
        )
      );
    
    console.log(`[KillSwitch] Activated for user ${userId}, account ${tradovateAccountId}: ${reason}`);
  } catch (error) {
    console.error("[Database] Failed to activate kill switch:", error);
    throw error;
  }
}

export async function deactivateKillSwitch(
  userId: number,
  tradovateAccountId: number
): Promise<void> {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  try {
    await db
      .update(riskSettings)
      .set({
        killSwitchActive: false,
        killSwitchReason: null,
        killSwitchActivatedAt: null,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(riskSettings.userId, userId),
          eq(riskSettings.tradovateAccountId, tradovateAccountId)
        )
      );
    
    console.log(`[KillSwitch] Deactivated for user ${userId}, account ${tradovateAccountId}`);
  } catch (error) {
    console.error("[Database] Failed to deactivate kill switch:", error);
    throw error;
  }
}

export async function updatePeakBalance(
  userId: number,
  tradovateAccountId: number,
  currentBalance: number
): Promise<void> {
  const db = await getDb();
  if (!db) return;

  try {
    // Get current settings
    const current = await getRiskSettings(userId, tradovateAccountId);
    
    if (!current) return;
    
    const currentPeak = current.peakBalance ? parseFloat(current.peakBalance) : 0;
    
    // Only update if current balance exceeds peak
    if (currentBalance > currentPeak) {
      await db
        .update(riskSettings)
        .set({
          peakBalance: currentBalance.toString(),
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(riskSettings.userId, userId),
            eq(riskSettings.tradovateAccountId, tradovateAccountId)
          )
        );
    }
  } catch (error) {
    console.error("[Database] Failed to update peak balance:", error);
  }
}

export async function checkDrawdownLimit(
  userId: number,
  tradovateAccountId: number,
  currentBalance: number
): Promise<{ exceeded: boolean; reason?: string }> {
  const settings = await getRiskSettings(userId, tradovateAccountId);
  
  if (!settings || !settings.maxDrawdown || !settings.peakBalance) {
    return { exceeded: false };
  }
  
  const peak = parseFloat(settings.peakBalance);
  const maxDrawdown = parseFloat(settings.maxDrawdown);
  const drawdown = peak - currentBalance;
  
  if (drawdown >= maxDrawdown) {
    return {
      exceeded: true,
      reason: `Max drawdown exceeded: $${drawdown.toFixed(2)} loss from peak of $${peak.toFixed(2)} (limit: $${maxDrawdown.toFixed(2)})`,
    };
  }
  
  return { exceeded: false };
}

export async function getRiskSettingsByUserId(userId: number): Promise<RiskSettings[]> {
  const db = await getDb();
  if (!db) return [];

  try {
    return await db
      .select()
      .from(riskSettings)
      .where(eq(riskSettings.userId, userId));
  } catch (error) {
    console.error("[Database] Failed to get risk settings by user:", error);
    return [];
  }
}

import { eq, and, desc, or, like } from "drizzle-orm";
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
} from "../drizzle/schema";
import { ENV } from './_core/env';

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
        
        // Test connection
        const conn = await _pool.getConnection();
        conn.release();
        console.log('[Database] Connection pool initialized with', POOL_CONFIG.connectionLimit, 'connections');
      }
      
      _db = drizzle(_pool);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
      _pool = null;
    }
  }
  return _db;
}

// Get raw pool for direct queries (used in migrations)
export function getPool() {
  return _pool;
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

  try {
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
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;

  // Validate openId to prevent queries with undefined or malformed values
  if (!openId || openId.includes('undefined') || openId.includes('null')) {
    console.warn(`[Database] Invalid openId detected: ${openId}`);
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getUserByEmail(email: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateUser2FA(userId: number, enabled: boolean, secret?: string) {
  const db = await getDb();
  if (!db) return;

  await db.update(users)
    .set({ 
      twoFactorEnabled: enabled, 
      twoFactorSecret: secret || null 
    })
    .where(eq(users.id, userId));
}

export async function acceptTermsOfService(userId: number, version: string = "1.0") {
  const db = await getDb();
  if (!db) return;

  await db.update(users)
    .set({ 
      tosAcceptedAt: new Date(),
      tosVersion: version
    })
    .where(eq(users.id, userId));
}

export async function hasAcceptedTos(userId: number): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;

  const result = await db.select({ tosAcceptedAt: users.tosAcceptedAt })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  
  return result.length > 0 && result[0].tosAcceptedAt !== null;
}

export async function updateUserPersonalEmail(userId: number, email: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(users)
    .set({ 
      personalEmail: email,
      personalEmailVerified: true, // Auto-verify for now, can add email verification later
      personalEmailVerifiedAt: new Date()
    })
    .where(eq(users.id, userId));
}

export async function getUserPersonalEmail(userId: number): Promise<string | null> {
  const db = await getDb();
  if (!db) return null;

  const result = await db.select({ personalEmail: users.personalEmail })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  
  return result.length > 0 ? result[0].personalEmail : null;
}

// ==================== Tradovate Account Operations ====================

export async function createTradovateAccount(account: InsertTradovateAccount): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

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
}

export async function getTradovateAccountsByUser(userId: number): Promise<TradovateAccount[]> {
  const db = await getDb();
  if (!db) return [];

  return await db.select()
    .from(tradovateAccounts)
    .where(eq(tradovateAccounts.userId, userId))
    .limit(100);
}

export async function getTradovateAccountById(id: number): Promise<TradovateAccount | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select()
    .from(tradovateAccounts)
    .where(eq(tradovateAccounts.id, id))
    .limit(1);
  return result[0];
}

export async function updateTradovateAccountTokens(
  id: number, 
  encryptedAccessToken: string,
  encryptedMdAccessToken: string | null,
  tokenExpiresAt: Date
) {
  const db = await getDb();
  if (!db) return;

  await db.update(tradovateAccounts)
    .set({
      encryptedAccessToken,
      encryptedMdAccessToken,
      tokenExpiresAt,
      connectionStatus: 'connected',
      lastConnected: new Date(),
    })
    .where(eq(tradovateAccounts.id, id));
}

export async function deleteTradovateAccount(id: number, userId: number) {
  const db = await getDb();
  if (!db) return;

  await db.delete(tradovateAccounts)
    .where(and(
      eq(tradovateAccounts.id, id),
      eq(tradovateAccounts.userId, userId)
    ));
}

// ==================== Webhook Operations ====================

export async function createWebhook(webhook: InsertWebhook): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(webhooks).values(webhook);
  return result[0].insertId;
}

export async function getWebhooksByUser(userId: number): Promise<Webhook[]> {
  const db = await getDb();
  if (!db) return [];

  return await db.select()
    .from(webhooks)
    .where(eq(webhooks.userId, userId))
    .limit(100);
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
    .where(eq(ipWhitelist.userId, userId))
    .limit(100);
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
    ))
    .limit(100);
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

  const result = await db.execute(
    `SELECT * FROM risk_settings WHERE tradovateAccountId = ? LIMIT 1`,
    [tradovateAccountId]
  );
  const rows = result[0] as any[];
  return rows.length > 0 ? rows[0] : undefined;
}

export async function getRiskSettingsByUser(userId: number): Promise<RiskSettings[]> {
  const db = await getDb();
  if (!db) return [];

  const result = await db.execute(
    `SELECT * FROM risk_settings WHERE userId = ? LIMIT 100`,
    [userId]
  );
  return result[0] as RiskSettings[];
}

export async function upsertRiskSettings(settings: InsertRiskSettings): Promise<void> {
  const db = await getDb();
  if (!db) return;

  try {
    await db.execute(
    `INSERT INTO risk_settings (userId, tradovateAccountId, dailyLossLimit, maxDrawdown, maxPositionSize, killSwitchActive, killSwitchReason, killSwitchActivatedAt, peakBalance)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) AS new_row
     ON DUPLICATE KEY UPDATE
       dailyLossLimit = COALESCE(new_row.dailyLossLimit, dailyLossLimit),
       maxDrawdown = COALESCE(new_row.maxDrawdown, maxDrawdown),
       maxPositionSize = COALESCE(new_row.maxPositionSize, maxPositionSize),
       killSwitchActive = new_row.killSwitchActive,
       killSwitchReason = new_row.killSwitchReason,
       killSwitchActivatedAt = new_row.killSwitchActivatedAt,
       peakBalance = COALESCE(new_row.peakBalance, peakBalance),
       updatedAt = CURRENT_TIMESTAMP`,
    [
      settings.userId,
      settings.tradovateAccountId,
      settings.dailyLossLimit || null,
      settings.maxDrawdown || null,
      settings.maxPositionSize || null,
      settings.killSwitchActive || false,
      settings.killSwitchReason || null,
      settings.killSwitchActivatedAt || null,
      settings.peakBalance || null
      ]
    );
  } catch (error: any) {
    console.error("[DB] upsertRiskSettings failed:", error.message, error.code, error.sqlMessage);
    throw error;
  }
}

export async function activateKillSwitch(tradovateAccountId: number, reason: string): Promise<void> {
  const db = await getDb();
  if (!db) return;

  await db.execute(
    `UPDATE risk_settings SET killSwitchActive = TRUE, killSwitchReason = ?, killSwitchActivatedAt = CURRENT_TIMESTAMP WHERE tradovateAccountId = ?`,
    [reason, tradovateAccountId]
  );
}

export async function deactivateKillSwitch(tradovateAccountId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;

  await db.execute(
    `UPDATE risk_settings SET killSwitchActive = FALSE, killSwitchReason = NULL, killSwitchActivatedAt = NULL WHERE tradovateAccountId = ?`,
    [tradovateAccountId]
  );
}

export async function updatePeakBalance(tradovateAccountId: number, balance: string): Promise<void> {
  const db = await getDb();
  if (!db) return;

  await db.execute(
    `UPDATE risk_settings SET peakBalance = GREATEST(COALESCE(peakBalance, 0), ?) WHERE tradovateAccountId = ?`,
    [balance, tradovateAccountId]
  );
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

  const result = await db.execute(
    `SELECT * FROM daily_performance WHERE tradovateAccountId = ? AND tradeDate = ? LIMIT 1`,
    [tradovateAccountId, date]
  );
  const rows = result[0] as any[];
  return rows.length > 0 ? rows[0] : undefined;
}

export async function getDailyPerformanceHistory(tradovateAccountId: number, limit: number = 30): Promise<DailyPerformance[]> {
  const db = await getDb();
  if (!db) return [];

  const result = await db.execute(
    `SELECT * FROM daily_performance WHERE tradovateAccountId = ? ORDER BY tradeDate DESC LIMIT ?`,
    [tradovateAccountId, limit]
  );
  return result[0] as DailyPerformance[];
}

export async function getDailyPerformanceByUser(userId: number, limit: number = 90): Promise<DailyPerformance[]> {
  const db = await getDb();
  if (!db) return [];

  const result = await db.execute(
    `SELECT * FROM daily_performance WHERE userId = ? ORDER BY tradeDate DESC LIMIT ?`,
    [userId, limit]
  );
  return result[0] as DailyPerformance[];
}

export async function upsertDailyPerformance(perf: InsertDailyPerformance): Promise<void> {
  const db = await getDb();
  if (!db) return;

  await db.execute(
    `INSERT INTO daily_performance (userId, tradovateAccountId, tradeDate, startingBalance, endingBalance, realizedPnl, unrealizedPnl, totalPnl, tradesExecuted, winningTrades, losingTrades)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       endingBalance = VALUES(endingBalance),
       realizedPnl = VALUES(realizedPnl),
       unrealizedPnl = VALUES(unrealizedPnl),
       totalPnl = VALUES(totalPnl),
       tradesExecuted = VALUES(tradesExecuted),
       winningTrades = VALUES(winningTrades),
       losingTrades = VALUES(losingTrades),
       updatedAt = CURRENT_TIMESTAMP`,
    [
      perf.userId,
      perf.tradovateAccountId,
      perf.tradeDate,
      perf.startingBalance || null,
      perf.endingBalance || null,
      perf.realizedPnl || '0',
      perf.unrealizedPnl || '0',
      perf.totalPnl || '0',
      perf.tradesExecuted || 0,
      perf.winningTrades || 0,
      perf.losingTrades || 0
    ]
  );
}

export async function incrementDailyTradeCount(tradovateAccountId: number, date: string, isWin: boolean): Promise<void> {
  const db = await getDb();
  if (!db) return;

  const winIncrement = isWin ? 1 : 0;
  const lossIncrement = isWin ? 0 : 1;

  await db.execute(
    `UPDATE daily_performance 
     SET tradesExecuted = tradesExecuted + 1, 
         winningTrades = winningTrades + ?,
         losingTrades = losingTrades + ?
     WHERE tradovateAccountId = ? AND tradeDate = ?`,
    [winIncrement, lossIncrement, tradovateAccountId, date]
  );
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

  let query = `SELECT * FROM daily_performance WHERE userId = ?`;
  const params: any[] = [userId];
  
  if (tradovateAccountId) {
    query += ` AND tradovateAccountId = ?`;
    params.push(tradovateAccountId);
  }
  
  query += ` ORDER BY tradeDate ASC LIMIT 365`; // Limit to 1 year of data

  const result = await db.execute(query, params);
  const rows = result[0] as DailyPerformance[];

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
  // First check if user is whitelisted for lifetime access
  const user = await getUserById(userId);
  if (user?.isLifetimeWhitelisted) {
    return true;
  }
  
  // Then check regular subscription status
  const subscription = await getSubscriptionByUser(userId);
  return subscription?.status === 'active' || subscription?.status === 'trialing';
}

/**
 * Check if an email is whitelisted for lifetime access
 * Used during signup to auto-grant whitelist status
 */
export async function isEmailWhitelisted(email: string): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;
  
  const whitelistedUser = await db.select()
    .from(users)
    .where(
      and(
        or(
          eq(users.email, email),
          eq(users.personalEmail, email)
        ),
        eq(users.isLifetimeWhitelisted, true)
      )
    )
    .limit(1);
  
  return whitelistedUser.length > 0;
}

/**
 * Get whitelist entry by email (for merging during signup)
 */
export async function getWhitelistEntry(email: string) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select()
    .from(users)
    .where(
      and(
        or(
          eq(users.email, email),
          eq(users.personalEmail, email)
        ),
        eq(users.isLifetimeWhitelisted, true),
        like(users.openId, 'whitelist_%')
      )
    )
    .limit(1);
  
  return result.length > 0 ? result[0] : null;
}
