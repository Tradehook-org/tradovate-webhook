import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, boolean, json, bigint, index, decimal } from "drizzle-orm/mysql-core";

/**
 * Risk Management Settings per Tradovate Account
 * Controls kill switch, position limits, and drawdown protection
 */
export const riskSettings = mysqlTable("risk_settings", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  tradovateAccountId: int("tradovateAccountId").notNull(),
  
  // Daily loss protection
  dailyLossLimit: decimal("dailyLossLimit", { precision: 10, scale: 2 }),
  
  // Maximum drawdown from peak
  maxDrawdown: decimal("maxDrawdown", { precision: 10, scale: 2 }),
  
  // Position size limits
  maxPositionSize: int("maxPositionSize"),
  
  // Kill switch state
  killSwitchActive: boolean("killSwitchActive").default(false).notNull(),
  killSwitchReason: text("killSwitchReason"),
  killSwitchActivatedAt: timestamp("killSwitchActivatedAt"),
  
  // Peak balance tracking for drawdown calculation
  peakBalance: decimal("peakBalance", { precision: 12, scale: 2 }),
  
  // Timestamps
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  // Unique constraint: one risk setting per user+account combo
  userAccountIdx: index("user_account_idx").on(table.userId, table.tradovateAccountId),
}));

export type RiskSettings = typeof riskSettings.$inferSelect;
export type InsertRiskSettings = typeof riskSettings.$inferInsert;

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
  
  // Personal email (separate from auto-generated Tradovate email)
  personalEmail: varchar("personalEmail", { length: 320 }),
  personalEmailVerified: boolean("personalEmailVerified").default(false),
  personalEmailVerifiedAt: timestamp("personalEmailVerifiedAt"),
  
  // Lifetime whitelist for free access
  isLifetimeWhitelisted: boolean("isLifetimeWhitelisted").default(false),
  tradovateUserId: varchar("tradovateUserId", { length: 64 }),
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
  executionStatus: mysqlEnum("executionStatus", ["pending", "sent", "filled", "rejected", "error", "blocked"]).default("pending"),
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
    "key_rotated", "settings_changed",
    "risk_settings_updated", "kill_switch_activated", "kill_switch_deactivated"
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


/**
 * NinjaTrader broker connections
 * Stores API keys for NinjaTrader polling authentication
 */
export const ninjatraderBrokers = mysqlTable("ninjatrader_brokers", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  
  // Broker identification
  brokerName: varchar("brokerName", { length: 128 }).notNull(), // e.g., "NinjaTrader - Interactive Brokers"
  accountName: varchar("accountName", { length: 128 }), // User's account identifier
  
  // API Key for polling authentication
  apiKey: varchar("apiKey", { length: 64 }).notNull().unique(),
  apiKeyHash: varchar("apiKeyHash", { length: 128 }), // For secure comparison
  
  // Environment
  environment: mysqlEnum("environment", ["demo", "live"]).default("demo").notNull(),
  
  // Polling configuration
  pollingIntervalMs: int("pollingIntervalMs").default(500), // Default 500ms
  maxSignalAgeSeconds: int("maxSignalAgeSeconds").default(30), // Expire signals after 30s
  
  // Status
  isActive: boolean("isActive").default(true).notNull(),
  lastPolledAt: timestamp("lastPolledAt"),
  lastExecutedAt: timestamp("lastExecutedAt"),
  connectionStatus: mysqlEnum("connectionStatus", ["connected", "disconnected", "error"]).default("disconnected"),
  
  // Statistics
  totalSignalsReceived: int("totalSignalsReceived").default(0),
  totalSignalsExecuted: int("totalSignalsExecuted").default(0),
  totalSignalsFailed: int("totalSignalsFailed").default(0),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type NinjatraderBroker = typeof ninjatraderBrokers.$inferSelect;
export type InsertNinjatraderBroker = typeof ninjatraderBrokers.$inferInsert;

/**
 * NinjaTrader signal queue
 * Stores pending signals for NinjaTrader to poll and execute
 */
export const ninjatraderSignals = mysqlTable("ninjatrader_signals", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  brokerId: int("brokerId").notNull(), // Links to ninjatraderBrokers.id
  webhookId: int("webhookId"), // Links to webhooks.id (if from webhook)
  
  // Signal identification
  signalId: varchar("signalId", { length: 64 }).notNull().unique(), // UUID for tracking
  
  // Signal data
  action: mysqlEnum("action", ["buy", "sell", "close", "cancel"]).notNull(),
  symbol: varchar("symbol", { length: 32 }).notNull(), // TradingView format (ES1!)
  ninjatraderSymbol: varchar("ninjatraderSymbol", { length: 32 }), // NinjaTrader format (ES 03-26)
  quantity: int("quantity").notNull().default(1),
  orderType: mysqlEnum("orderType", ["market", "limit", "stop", "stop_limit"]).default("market"),
  limitPrice: text("limitPrice"),
  stopPrice: text("stopPrice"),
  
  // Original alert data
  rawPayload: text("rawPayload"), // Original JSON from TradingView
  alertPrice: text("alertPrice"),
  alertTime: varchar("alertTime", { length: 64 }),
  
  // Signal status
  status: mysqlEnum("status", [
    "pending",      // Waiting to be polled
    "delivered",    // Sent to NinjaTrader (polled)
    "acknowledged", // NinjaTrader acknowledged receipt
    "executing",    // Order being placed
    "filled",       // Order filled
    "partial",      // Partially filled
    "rejected",     // Order rejected by broker
    "expired",      // Signal expired (not polled in time)
    "cancelled",    // Manually cancelled
    "error"         // Error during execution
  ]).default("pending").notNull(),
  
  // Execution details (reported back from NinjaTrader)
  ninjatraderOrderId: varchar("ninjatraderOrderId", { length: 64 }),
  filledQuantity: int("filledQuantity"),
  filledPrice: text("filledPrice"),
  executionTime: timestamp("executionTime"),
  
  // Error handling
  errorMessage: text("errorMessage"),
  retryCount: int("retryCount").default(0),
  maxRetries: int("maxRetries").default(3),
  
  // Timing
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  deliveredAt: timestamp("deliveredAt"),
  acknowledgedAt: timestamp("acknowledgedAt"),
  completedAt: timestamp("completedAt"),
  expiresAt: timestamp("expiresAt"), // When signal should be marked as expired
});

// Indexes for efficient polling
export const ninjatraderSignalsIndexes = {
  statusIdx: index("nt_signals_status_idx").on(ninjatraderSignals.status),
  brokerStatusIdx: index("nt_signals_broker_status_idx").on(ninjatraderSignals.brokerId, ninjatraderSignals.status),
  userIdx: index("nt_signals_user_idx").on(ninjatraderSignals.userId),
};

export type NinjatraderSignal = typeof ninjatraderSignals.$inferSelect;
export type InsertNinjatraderSignal = typeof ninjatraderSignals.$inferInsert;

/**
 * NinjaTrader webhooks - links webhooks to NinjaTrader brokers
 */
export const ninjatraderWebhooks = mysqlTable("ninjatrader_webhooks", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  brokerId: int("brokerId").notNull(), // Links to ninjatraderBrokers.id
  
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

export type NinjatraderWebhook = typeof ninjatraderWebhooks.$inferSelect;
export type InsertNinjatraderWebhook = typeof ninjatraderWebhooks.$inferInsert;


// ==================== AI Trading Journal Tables ====================

/**
 * Trade fills from Tradovate
 * Captures actual execution details from the broker
 */
export const tradeFills = mysqlTable("trade_fills", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  tradovateAccountId: int("tradovateAccountId").notNull(),
  tradeExecutionId: int("tradeExecutionId"), // Links to webhook-triggered trade (if applicable)
  
  // Tradovate identifiers
  tradovateFillId: bigint("tradovateFillId", { mode: "number" }).unique(),
  tradovateOrderId: bigint("tradovateOrderId", { mode: "number" }),
  tradovateContractId: int("tradovateContractId"),
  
  // Fill details
  symbol: varchar("symbol", { length: 32 }).notNull(),
  action: mysqlEnum("action", ["buy", "sell"]).notNull(),
  quantity: int("quantity").notNull(),
  price: varchar("price", { length: 32 }).notNull(), // Decimal as string for precision
  
  // Fee information
  commission: varchar("commission", { length: 32 }),
  
  // Timestamps from Tradovate
  fillTime: timestamp("fillTime").notNull(),
  
  // Sync metadata
  syncSource: mysqlEnum("syncSource", ["websocket", "rest_poll", "manual"]).default("websocket"),
  syncedAt: timestamp("syncedAt").defaultNow().notNull(),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const tradeFillsIndexes = {
  userIdx: index("fills_user_idx").on(tradeFills.userId),
  accountIdx: index("fills_account_idx").on(tradeFills.tradovateAccountId),
  orderIdx: index("fills_order_idx").on(tradeFills.tradovateOrderId),
  symbolIdx: index("fills_symbol_idx").on(tradeFills.symbol),
  fillTimeIdx: index("fills_time_idx").on(tradeFills.fillTime),
};

export type TradeFill = typeof tradeFills.$inferSelect;
export type InsertTradeFill = typeof tradeFills.$inferInsert;

/**
 * Position history - tracks complete position lifecycle
 * Each record represents a round-trip trade (entry + exit)
 */
export const positionHistory = mysqlTable("position_history", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  tradovateAccountId: int("tradovateAccountId").notNull(),
  
  // Position identification
  symbol: varchar("symbol", { length: 32 }).notNull(),
  direction: mysqlEnum("direction", ["long", "short"]).notNull(),
  
  // Entry details
  entryFillIds: json("entryFillIds"), // Array of fill IDs that opened position
  entryPrice: varchar("entryPrice", { length: 32 }).notNull(), // Average entry price
  entryTime: timestamp("entryTime").notNull(),
  entryQuantity: int("entryQuantity").notNull(),
  
  // Exit details (null if position still open)
  exitFillIds: json("exitFillIds"), // Array of fill IDs that closed position
  exitPrice: varchar("exitPrice", { length: 32 }),
  exitTime: timestamp("exitTime"),
  exitQuantity: int("exitQuantity"),
  
  // Current position state (for open positions)
  currentQuantity: int("currentQuantity").notNull(),
  
  // P&L calculations
  realizedPnl: varchar("realizedPnl", { length: 32 }), // In dollars
  realizedPnlTicks: int("realizedPnlTicks"), // In ticks for futures
  realizedPnlPercent: varchar("realizedPnlPercent", { length: 16 }),
  
  // Unrealized P&L (for open positions, updated periodically)
  unrealizedPnl: varchar("unrealizedPnl", { length: 32 }),
  lastMarkPrice: varchar("lastMarkPrice", { length: 32 }),
  lastMarkTime: timestamp("lastMarkTime"),
  
  // Duration
  holdDurationSeconds: int("holdDurationSeconds"),
  
  // Trade metrics
  maxFavorableExcursion: varchar("maxFavorableExcursion", { length: 32 }), // MFE
  maxAdverseExcursion: varchar("maxAdverseExcursion", { length: 32 }), // MAE
  
  // Commission totals
  totalCommission: varchar("totalCommission", { length: 32 }),
  
  // Status
  status: mysqlEnum("status", ["open", "closed", "partial"]).default("open").notNull(),
  
  // Strategy reference
  webhookId: int("webhookId"), // If opened via webhook
  strategyName: varchar("strategyName", { length: 128 }),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const positionHistoryIndexes = {
  userIdx: index("positions_user_idx").on(positionHistory.userId),
  accountIdx: index("positions_account_idx").on(positionHistory.tradovateAccountId),
  symbolIdx: index("positions_symbol_idx").on(positionHistory.symbol),
  statusIdx: index("positions_status_idx").on(positionHistory.status),
  entryTimeIdx: index("positions_entry_time_idx").on(positionHistory.entryTime),
};

export type PositionHistory = typeof positionHistory.$inferSelect;
export type InsertPositionHistory = typeof positionHistory.$inferInsert;

/**
 * Journal entries - AI-generated and user-annotated trade analysis
 */
export const journalEntries = mysqlTable("journal_entries", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  positionHistoryId: int("positionHistoryId").notNull(), // Links to closed position
  tradovateAccountId: int("tradovateAccountId").notNull(),
  
  // Trade context (denormalized for query performance)
  symbol: varchar("symbol", { length: 32 }).notNull(),
  direction: mysqlEnum("direction", ["long", "short"]).notNull(),
  entryTime: timestamp("entryTime").notNull(),
  exitTime: timestamp("exitTime"),
  entryPrice: varchar("entryPrice", { length: 32 }),
  exitPrice: varchar("exitPrice", { length: 32 }),
  quantity: int("quantity"),
  
  // Performance metrics
  pnl: varchar("pnl", { length: 32 }),
  pnlPercent: varchar("pnlPercent", { length: 16 }),
  holdDuration: int("holdDuration"), // seconds
  
  // AI-generated content
  aiSummary: text("aiSummary"), // Brief 1-2 sentence summary
  aiAnalysis: text("aiAnalysis"), // Detailed analysis
  aiPatterns: json("aiPatterns"), // Array of identified patterns
  aiSuggestions: text("aiSuggestions"), // Improvement suggestions
  aiSentiment: mysqlEnum("aiSentiment", ["positive", "negative", "neutral"]),
  aiConfidence: varchar("aiConfidence", { length: 8 }), // 0-100 confidence score
  aiGeneratedAt: timestamp("aiGeneratedAt"),
  aiModel: varchar("aiModel", { length: 64 }), // Model used for generation
  
  // User content
  userNotes: text("userNotes"),
  userRating: int("userRating"), // 1-5 self-rating
  userTags: json("userTags"), // Array of custom tags
  userEmotions: json("userEmotions"), // Array of emotional states
  userLessonsLearned: text("userLessonsLearned"),
  userMistakes: text("userMistakes"),
  userWhatWorked: text("userWhatWorked"),
  
  // Market context (captured at trade time)
  marketConditions: json("marketConditions"), // { trend, volatility, volume, etc. }
  
  // Attachments
  chartScreenshotUrl: text("chartScreenshotUrl"),
  attachments: json("attachments"), // Array of { type, url, description }
  
  // Strategy reference
  webhookId: int("webhookId"),
  strategyName: varchar("strategyName", { length: 128 }),
  
  // Status
  isReviewed: boolean("isReviewed").default(false).notNull(),
  isFavorite: boolean("isFavorite").default(false).notNull(),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const journalEntriesIndexes = {
  userIdx: index("journal_user_idx").on(journalEntries.userId),
  accountIdx: index("journal_account_idx").on(journalEntries.tradovateAccountId),
  symbolIdx: index("journal_symbol_idx").on(journalEntries.symbol),
  entryTimeIdx: index("journal_entry_time_idx").on(journalEntries.entryTime),
  positionIdx: index("journal_position_idx").on(journalEntries.positionHistoryId),
};

export type JournalEntry = typeof journalEntries.$inferSelect;
export type InsertJournalEntry = typeof journalEntries.$inferInsert;

/**
 * Journal insights - periodic AI-generated performance summaries
 */
export const journalInsights = mysqlTable("journal_insights", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  tradovateAccountId: int("tradovateAccountId"), // null = all accounts
  
  // Insight period
  periodType: mysqlEnum("periodType", ["daily", "weekly", "monthly", "quarterly", "yearly"]).notNull(),
  periodStart: timestamp("periodStart").notNull(),
  periodEnd: timestamp("periodEnd").notNull(),
  
  // Aggregated statistics
  totalTrades: int("totalTrades").default(0),
  winningTrades: int("winningTrades").default(0),
  losingTrades: int("losingTrades").default(0),
  breakEvenTrades: int("breakEvenTrades").default(0),
  
  // Performance metrics
  winRate: varchar("winRate", { length: 8 }), // Percentage
  totalPnl: varchar("totalPnl", { length: 32 }),
  averagePnl: varchar("averagePnl", { length: 32 }),
  averageWin: varchar("averageWin", { length: 32 }),
  averageLoss: varchar("averageLoss", { length: 32 }),
  largestWin: varchar("largestWin", { length: 32 }),
  largestLoss: varchar("largestLoss", { length: 32 }),
  profitFactor: varchar("profitFactor", { length: 16 }),
  sharpeRatio: varchar("sharpeRatio", { length: 16 }),
  
  // Duration metrics
  averageHoldTime: int("averageHoldTime"), // seconds
  longestHoldTime: int("longestHoldTime"),
  shortestHoldTime: int("shortestHoldTime"),
  
  // Symbol breakdown
  symbolBreakdown: json("symbolBreakdown"), // { symbol: { trades, pnl, winRate } }
  
  // Strategy breakdown
  strategyBreakdown: json("strategyBreakdown"), // { strategy: { trades, pnl, winRate } }
  
  // Time analysis
  bestTradingHours: json("bestTradingHours"), // { hour: { trades, pnl } }
  bestTradingDays: json("bestTradingDays"), // { dayOfWeek: { trades, pnl } }
  
  // AI insights
  aiSummary: text("aiSummary"),
  aiStrengths: json("aiStrengths"), // Array of strengths
  aiWeaknesses: json("aiWeaknesses"), // Array of weaknesses
  aiRecommendations: json("aiRecommendations"), // Array of recommendations
  aiPatternsSeen: json("aiPatternsSeen"), // Recurring patterns
  aiComparisonToPrevious: text("aiComparisonToPrevious"), // Comparison to previous period
  aiGeneratedAt: timestamp("aiGeneratedAt"),
  aiModel: varchar("aiModel", { length: 64 }),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const journalInsightsIndexes = {
  userIdx: index("insights_user_idx").on(journalInsights.userId),
  periodIdx: index("insights_period_idx").on(journalInsights.periodType, journalInsights.periodStart),
};

export type JournalInsight = typeof journalInsights.$inferSelect;
export type InsertJournalInsight = typeof journalInsights.$inferInsert;

/**
 * WebSocket sync state - tracks real-time connection status
 */
export const websocketSyncState = mysqlTable("websocket_sync_state", {
  id: int("id").autoincrement().primaryKey(),
  tradovateAccountId: int("tradovateAccountId").notNull().unique(),
  userId: int("userId").notNull(),
  
  // Connection state
  connectionStatus: mysqlEnum("connectionStatus", ["connected", "disconnected", "connecting", "error"]).default("disconnected").notNull(),
  lastConnectedAt: timestamp("lastConnectedAt"),
  lastDisconnectedAt: timestamp("lastDisconnectedAt"),
  disconnectReason: text("disconnectReason"),
  
  // Sync state
  lastSyncRequestId: int("lastSyncRequestId"),
  lastEventTimestamp: timestamp("lastEventTimestamp"),
  lastOrderId: bigint("lastOrderId", { mode: "number" }),
  lastFillId: bigint("lastFillId", { mode: "number" }),
  
  // Reconnection tracking
  reconnectAttempts: int("reconnectAttempts").default(0),
  nextReconnectAt: timestamp("nextReconnectAt"),
  
  // Health metrics
  messagesReceived: int("messagesReceived").default(0),
  messagesSinceLastHeartbeat: int("messagesSinceLastHeartbeat").default(0),
  lastHeartbeatAt: timestamp("lastHeartbeatAt"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type WebsocketSyncState = typeof websocketSyncState.$inferSelect;
export type InsertWebsocketSyncState = typeof websocketSyncState.$inferInsert;

/**
 * Trade sync queue - pending items to reconcile
 */
export const tradeSyncQueue = mysqlTable("trade_sync_queue", {
  id: int("id").autoincrement().primaryKey(),
  tradovateAccountId: int("tradovateAccountId").notNull(),
  userId: int("userId").notNull(),
  
  // Item to sync
  entityType: mysqlEnum("entityType", ["order", "fill", "position"]).notNull(),
  entityId: bigint("entityId", { mode: "number" }).notNull(),
  
  // Sync status
  status: mysqlEnum("status", ["pending", "processing", "completed", "failed"]).default("pending").notNull(),
  attempts: int("attempts").default(0),
  lastAttemptAt: timestamp("lastAttemptAt"),
  errorMessage: text("errorMessage"),
  
  // Raw data from Tradovate
  rawData: json("rawData"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const tradeSyncQueueIndexes = {
  statusIdx: index("sync_queue_status_idx").on(tradeSyncQueue.status),
  accountIdx: index("sync_queue_account_idx").on(tradeSyncQueue.tradovateAccountId),
};

export type TradeSyncQueue = typeof tradeSyncQueue.$inferSelect;
export type InsertTradeSyncQueue = typeof tradeSyncQueue.$inferInsert;


// ============================================================================
// Risk Management Tables
// ============================================================================

/**
 * Risk settings per Tradovate account
 */
export const riskSettings = mysqlTable("risk_settings", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  tradovateAccountId: int("tradovateAccountId").notNull().unique(),
  
  // Risk limits - using decimal type to match database DECIMAL(15,2)
  dailyLossLimit: decimal("dailyLossLimit", { precision: 15, scale: 2 }),
  maxDrawdown: decimal("maxDrawdown", { precision: 15, scale: 2 }),
  maxPositionSize: int("maxPositionSize"),
  
  // Kill switch
  killSwitchActive: boolean("killSwitchActive").default(false).notNull(),
  killSwitchReason: varchar("killSwitchReason", { length: 255 }),
  killSwitchActivatedAt: timestamp("killSwitchActivatedAt"),
  
  // Peak balance tracking for drawdown calculation
  peakBalance: decimal("peakBalance", { precision: 15, scale: 2 }),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  userIdx: index("risk_settings_user_idx").on(table.userId),
}));

export type RiskSettings = typeof riskSettings.$inferSelect;
export type InsertRiskSettings = typeof riskSettings.$inferInsert;

/**
 * Daily performance tracking per account
 */
export const dailyPerformance = mysqlTable("daily_performance", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  tradovateAccountId: int("tradovateAccountId").notNull(),
  tradeDate: varchar("tradeDate", { length: 10 }).notNull(), // YYYY-MM-DD format
  
  // Balance tracking
  startingBalance: varchar("startingBalance", { length: 50 }),
  endingBalance: varchar("endingBalance", { length: 50 }),
  
  // P&L tracking
  realizedPnl: varchar("realizedPnl", { length: 50 }).default("0").notNull(),
  unrealizedPnl: varchar("unrealizedPnl", { length: 50 }).default("0").notNull(),
  totalPnl: varchar("totalPnl", { length: 50 }).default("0").notNull(),
  
  // Trade statistics
  tradesExecuted: int("tradesExecuted").default(0).notNull(),
  winningTrades: int("winningTrades").default(0).notNull(),
  losingTrades: int("losingTrades").default(0).notNull(),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  accountDateIdx: index("daily_perf_account_date_idx").on(table.tradovateAccountId, table.tradeDate),
  userIdx: index("daily_perf_user_idx").on(table.userId),
}));

export type DailyPerformance = typeof dailyPerformance.$inferSelect;
export type InsertDailyPerformance = typeof dailyPerformance.$inferInsert;
