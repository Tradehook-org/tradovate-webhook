import { eq, and, desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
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

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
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

// ==================== Tradovate Account Operations ====================

export async function createTradovateAccount(account: InsertTradovateAccount): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(tradovateAccounts).values(account);
  return result[0].insertId;
}

export async function getTradovateAccountsByUser(userId: number): Promise<TradovateAccount[]> {
  const db = await getDb();
  if (!db) return [];

  return await db.select()
    .from(tradovateAccounts)
    .where(eq(tradovateAccounts.userId, userId));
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
    .where(eq(webhooks.userId, userId));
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
