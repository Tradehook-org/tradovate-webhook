import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, boolean, json, bigint, index } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }).unique(),
  passwordHash: text("passwordHash"), // bcrypt hashed password for local auth
  loginMethod: varchar("loginMethod", { length: 64 }).default("local"),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
  
  // 2FA Settings
  twoFactorEnabled: boolean("twoFactorEnabled").default(false).notNull(),
  twoFactorSecret: text("twoFactorSecret"), // Encrypted TOTP secret
  
  // Post-quantum public key for this user (Kyber public key)
  pqPublicKey: text("pqPublicKey"),
  // Dilithium public key for signature verification
  dilithiumPublicKey: text("dilithiumPublicKey"),
  
  // Terms of Service acceptance
  tosAcceptedAt: timestamp("tosAcceptedAt"),
  tosVersion: varchar("tosVersion", { length: 20 }),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Trusted devices for 2FA
 */
export const trustedDevices = mysqlTable("trusted_devices", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  deviceFingerprint: varchar("deviceFingerprint", { length: 128 }).notNull(),
  deviceName: varchar("deviceName", { length: 255 }),
  userAgent: text("userAgent"),
  ipAddress: varchar("ipAddress", { length: 45 }),
  lastUsed: timestamp("lastUsed").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  isActive: boolean("isActive").default(true).notNull(),
});

export type TrustedDevice = typeof trustedDevices.$inferSelect;
export type InsertTrustedDevice = typeof trustedDevices.$inferInsert;

/**
 * 2FA Verification codes (temporary)
 */
export const verificationCodes = mysqlTable("verification_codes", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  code: varchar("code", { length: 10 }).notNull(),
  type: mysqlEnum("type", ["email", "totp", "backup"]).notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  used: boolean("used").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type VerificationCode = typeof verificationCodes.$inferSelect;
export type InsertVerificationCode = typeof verificationCodes.$inferInsert;

/**
 * Tradovate account connections
 */
export const tradovateAccounts = mysqlTable("tradovate_accounts", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  
  // Account identification
  tradovateUserId: int("tradovateUserId"),
  tradovateAccountId: int("tradovateAccountId"),
  accountName: varchar("accountName", { length: 64 }),
  accountSpec: varchar("accountSpec", { length: 64 }),
  
  // Environment
  environment: mysqlEnum("environment", ["demo", "live"]).notNull(),
  
  // Encrypted credentials (using post-quantum encryption)
  encryptedApiKey: text("encryptedApiKey"), // Kyber-encrypted (legacy)
  encryptedApiSecret: text("encryptedApiSecret"), // Kyber-encrypted (legacy)
  encryptedUsername: text("encryptedUsername"),
  encryptedPassword: text("encryptedPassword"),
  encryptedCid: text("encryptedCid"), // Kyber-encrypted Client ID
  encryptedSec: text("encryptedSec"), // Kyber-encrypted API Secret
  
  // OAuth tokens (encrypted)
  encryptedAccessToken: text("encryptedAccessToken"),
  encryptedMdAccessToken: text("encryptedMdAccessToken"),
  tokenExpiresAt: timestamp("tokenExpiresAt"),
  
  // Encryption metadata
  encryptionKeyId: varchar("encryptionKeyId", { length: 64 }), // Reference to key used
  encryptionNonce: text("encryptionNonce"), // Nonce used for encryption
  
  // Status
  isActive: boolean("isActive").default(true).notNull(),
  lastConnected: timestamp("lastConnected"),
  connectionStatus: mysqlEnum("connectionStatus", ["connected", "disconnected", "error"]).default("disconnected"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type TradovateAccount = typeof tradovateAccounts.$inferSelect;
export type InsertTradovateAccount = typeof tradovateAccounts.$inferInsert;

/**
 * IP Whitelist for webhook security
 */
export const ipWhitelist = mysqlTable("ip_whitelist", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  ipAddress: varchar("ipAddress", { length: 45 }).notNull(), // IPv4 or IPv6
  cidrRange: varchar("cidrRange", { length: 49 }), // Optional CIDR notation
  description: varchar("description", { length: 255 }),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type IpWhitelist = typeof ipWhitelist.$inferSelect;
export type InsertIpWhitelist = typeof ipWhitelist.$inferInsert;

/**
 * Webhooks - unique URL per strategy per account
 */
export const webhooks = mysqlTable("webhooks", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  tradovateAccountId: int("tradovateAccountId").notNull(), // Links to tradovateAccounts.id
  
  // Unique webhook identifier
  webhookToken: varchar("webhookToken", { length: 64 }).notNull().unique(),
  
  // Strategy configuration
  strategyName: varchar("strategyName", { length: 128 }).notNull(),
  strategyDescription: text("strategyDescription"),
  
  // Symbol mapping (optional - can override incoming ticker)
  symbolOverride: varchar("symbolOverride", { length: 32 }),
  
  // Quantity settings
  defaultQuantity: int("defaultQuantity").default(1),
  useAlertQuantity: boolean("useAlertQuantity").default(true).notNull(),
  maxQuantity: int("maxQuantity"), // Safety limit
  
  // Order settings
  orderType: mysqlEnum("orderType", ["market", "limit", "stop", "stop_limit"]).default("market"),
  
  // Security settings
  requireIpWhitelist: boolean("requireIpWhitelist").default(false).notNull(),
  requireSignature: boolean("requireSignature").default(false).notNull(), // Dilithium signature verification
  
  // Digital signature for webhook verification (Dilithium)
  webhookSignatureKey: text("webhookSignatureKey"),
  
  // Status
  isActive: boolean("isActive").default(true).notNull(),
  
  // Statistics
  totalExecutions: int("totalExecutions").default(0),
  successfulExecutions: int("successfulExecutions").default(0),
  failedExecutions: int("failedExecutions").default(0),
  lastExecutedAt: timestamp("lastExecutedAt"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Webhook = typeof webhooks.$inferSelect;
export type InsertWebhook = typeof webhooks.$inferInsert;

/**
 * Trade execution log
 */
export const tradeExecutions = mysqlTable("trade_executions", {
  id: int("id").autoincrement().primaryKey(),
  webhookId: int("webhookId").notNull(),
  userId: int("userId").notNull(),
  tradovateAccountId: int("tradovateAccountId").notNull(),
  
  // Incoming alert data
  rawPayload: text("rawPayload"), // Original JSON from TradingView
  ticker: varchar("ticker", { length: 32 }),
  action: mysqlEnum("action", ["buy", "sell"]),
  sentiment: varchar("sentiment", { length: 32 }), // long, short, flat
  quantity: int("quantity"),
  alertPrice: text("alertPrice"), // Price from alert
  alertTime: varchar("alertTime", { length: 64 }), // Time from alert
  
  // Tradovate order details
  tradovateOrderId: bigint("tradovateOrderId", { mode: "number" }),
  tradovateSymbol: varchar("tradovateSymbol", { length: 32 }),
  orderType: varchar("orderType", { length: 32 }),
  orderStatus: varchar("orderStatus", { length: 32 }),
  filledQuantity: int("filledQuantity"),
  filledPrice: text("filledPrice"),
  
  // Execution metadata
  executionStatus: mysqlEnum("executionStatus", ["pending", "sent", "filled", "rejected", "error"]).default("pending"),
  errorMessage: text("errorMessage"),
  
  // Security info
  sourceIp: varchar("sourceIp", { length: 45 }),
  signatureValid: boolean("signatureValid"),
  
  // Timing
  receivedAt: timestamp("receivedAt").defaultNow().notNull(),
  sentToTradovateAt: timestamp("sentToTradovateAt"),
  completedAt: timestamp("completedAt"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type TradeExecution = typeof tradeExecutions.$inferSelect;
export type InsertTradeExecution = typeof tradeExecutions.$inferInsert;

/**
 * Post-quantum encryption keys (master keys for the system)
 */
export const encryptionKeys = mysqlTable("encryption_keys", {
  id: int("id").autoincrement().primaryKey(),
  keyId: varchar("keyId", { length: 64 }).notNull().unique(),
  
  // Key type
  algorithm: mysqlEnum("algorithm", ["kyber512", "kyber768", "kyber1024", "dilithium2", "dilithium3", "dilithium5"]).notNull(),
  
  // Encrypted private key (encrypted with master password)
  encryptedPrivateKey: text("encryptedPrivateKey"),
  publicKey: text("publicKey"),
  
  // Key metadata
  purpose: mysqlEnum("purpose", ["encryption", "signing"]).notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  expiresAt: timestamp("expiresAt"),
  rotatedAt: timestamp("rotatedAt"),
});

export type EncryptionKey = typeof encryptionKeys.$inferSelect;
export type InsertEncryptionKey = typeof encryptionKeys.$inferInsert;

/**
 * Audit log for security events
 */
export const auditLogs = mysqlTable("audit_logs", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId"),
  
  eventType: mysqlEnum("eventType", [
    "login", "logout", "login_failed",
    "2fa_enabled", "2fa_disabled", "2fa_verified", "2fa_failed",
    "device_trusted", "device_removed",
    "account_connected", "account_disconnected",
    "webhook_created", "webhook_deleted", "webhook_executed",
    "ip_whitelisted", "ip_removed",
    "trade_placed", "trade_failed",
    "key_rotated", "settings_changed"
  ]).notNull(),
  
  description: text("description"),
  metadata: json("metadata"), // Additional context
  
  ipAddress: varchar("ipAddress", { length: 45 }),
  userAgent: text("userAgent"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = typeof auditLogs.$inferInsert;

/**
 * User security settings
 */
export const securitySettings = mysqlTable("security_settings", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  
  // IP whitelist settings
  enforceIpWhitelist: boolean("enforceIpWhitelist").default(false).notNull(),
  allowTradingViewIps: boolean("allowTradingViewIps").default(true).notNull(), // Auto-allow known TV IPs
  
  // 2FA settings
  require2faForTrades: boolean("require2faForTrades").default(false).notNull(),
  require2faForSettings: boolean("require2faForSettings").default(true).notNull(),
  
  // Session settings
  sessionTimeoutMinutes: int("sessionTimeoutMinutes").default(60),
  
  // Notification settings
  notifyOnTrade: boolean("notifyOnTrade").default(true).notNull(),
  notifyOnLogin: boolean("notifyOnLogin").default(true).notNull(),
  notifyOnError: boolean("notifyOnError").default(true).notNull(),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type SecuritySettings = typeof securitySettings.$inferSelect;
export type InsertSecuritySettings = typeof securitySettings.$inferInsert;


/**
 * Stripe subscriptions for webhook access
 */
export const subscriptions = mysqlTable("subscriptions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  
  // Stripe identifiers
  stripeCustomerId: varchar("stripeCustomerId", { length: 255 }).unique(),
  stripeSubscriptionId: varchar("stripeSubscriptionId", { length: 255 }).unique(),
  stripePriceId: varchar("stripePriceId", { length: 255 }),
  
  // Subscription status
  status: mysqlEnum("status", [
    "active", 
    "canceled", 
    "incomplete", 
    "incomplete_expired", 
    "past_due", 
    "trialing", 
    "unpaid",
    "paused"
  ]).default("incomplete").notNull(),
  
  // Billing period
  currentPeriodStart: timestamp("currentPeriodStart"),
  currentPeriodEnd: timestamp("currentPeriodEnd"),
  cancelAtPeriodEnd: boolean("cancelAtPeriodEnd").default(false).notNull(),
  canceledAt: timestamp("canceledAt"),
  
  // Plan details
  planName: varchar("planName", { length: 128 }).default("Pro"),
  planAmount: int("planAmount").default(10000), // Amount in cents ($100.00)
  planCurrency: varchar("planCurrency", { length: 3 }).default("usd"),
  planInterval: mysqlEnum("planInterval", ["month", "year"]).default("month"),
  
  // Trial info (if applicable)
  trialStart: timestamp("trialStart"),
  trialEnd: timestamp("trialEnd"),
  
  // Metadata
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

// Indexes for heavy load optimization
export const subscriptionsIndexes = {
  statusIdx: index("status_idx").on(subscriptions.status),
  stripeCustomerIdx: index("stripe_customer_idx").on(subscriptions.stripeCustomerId),
};

export type Subscription = typeof subscriptions.$inferSelect;
export type InsertSubscription = typeof subscriptions.$inferInsert;

/**
 * Payment history
 */
export const payments = mysqlTable("payments", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  subscriptionId: int("subscriptionId"),
  
  // Stripe identifiers
  stripePaymentIntentId: varchar("stripePaymentIntentId", { length: 255 }).unique(),
  stripeInvoiceId: varchar("stripeInvoiceId", { length: 255 }),
  
  // Payment details
  amount: int("amount").notNull(), // Amount in cents
  currency: varchar("currency", { length: 3 }).default("usd"),
  status: mysqlEnum("status", ["succeeded", "pending", "failed", "refunded"]).notNull(),
  
  // Invoice details
  invoiceUrl: text("invoiceUrl"),
  invoicePdf: text("invoicePdf"),
  
  // Metadata
  description: text("description"),
  failureMessage: text("failureMessage"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Payment = typeof payments.$inferSelect;
export type InsertPayment = typeof payments.$inferInsert;
