import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import * as schema from "../../drizzle/schema";

/**
 * Run database migrations on startup
 * This ensures the database schema is up to date
 */
export async function runMigrations() {
  if (!process.env.DATABASE_URL) {
    console.warn("[Migration] No DATABASE_URL, skipping migrations");
    return;
  }

  try {
    const db = drizzle(process.env.DATABASE_URL);
    console.log("[Migration] Running database migrations...");

    // Create users table if it doesn't exist
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        openId VARCHAR(64) NOT NULL UNIQUE,
        name TEXT,
        email VARCHAR(320) UNIQUE,
        passwordHash TEXT,
        loginMethod VARCHAR(64) DEFAULT 'local',
        role ENUM('user', 'admin') DEFAULT 'user' NOT NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP NOT NULL,
        lastSignedIn TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        twoFactorEnabled BOOLEAN DEFAULT FALSE NOT NULL,
        twoFactorSecret TEXT,
        pqPublicKey TEXT,
        dilithiumPublicKey TEXT
      )
    `);
    console.log("[Migration] users table ready");

    // Add missing columns to users table if they don't exist
    // MySQL doesn't support IF NOT EXISTS for ADD COLUMN, so we check first
    try {
      const [columns] = await db.execute(sql`SHOW COLUMNS FROM users LIKE 'tosAcceptedAt'`);
      if (!columns || (Array.isArray(columns) && columns.length === 0)) {
        await db.execute(sql`ALTER TABLE users ADD COLUMN tosAcceptedAt TIMESTAMP NULL`);
        console.log("[Migration] Added tosAcceptedAt column");
      }
    } catch (e) {
      console.log("[Migration] tosAcceptedAt column check/add failed:", e);
    }
    
    try {
      const [columns] = await db.execute(sql`SHOW COLUMNS FROM users LIKE 'tosVersion'`);
      if (!columns || (Array.isArray(columns) && columns.length === 0)) {
        await db.execute(sql`ALTER TABLE users ADD COLUMN tosVersion VARCHAR(20) NULL`);
        console.log("[Migration] Added tosVersion column");
      }
    } catch (e) {
      console.log("[Migration] tosVersion column check/add failed:", e);
    }
    
    console.log("[Migration] users table columns verified");

    // Create trusted_devices table
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS trusted_devices (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        deviceFingerprint VARCHAR(128) NOT NULL,
        deviceName VARCHAR(255),
        userAgent TEXT,
        ipAddress VARCHAR(45),
        lastUsed TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        isActive BOOLEAN DEFAULT TRUE NOT NULL
      )
    `);
    console.log("[Migration] trusted_devices table ready");

    // Create verification_codes table
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS verification_codes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        code VARCHAR(10) NOT NULL,
        type ENUM('email', 'totp', 'backup') NOT NULL,
        expiresAt TIMESTAMP NOT NULL,
        used BOOLEAN DEFAULT FALSE NOT NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      )
    `);
    console.log("[Migration] verification_codes table ready");

    // Create tradovate_accounts table
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS tradovate_accounts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        tradovateUserId INT,
        tradovateAccountId INT,
        accountName VARCHAR(64),
        accountSpec VARCHAR(64),
        environment ENUM('demo', 'live') NOT NULL,
        encryptedApiKey TEXT,
        encryptedApiSecret TEXT,
        encryptedUsername TEXT,
        encryptedPassword TEXT,
        encryptedCid TEXT,
        encryptedSec TEXT,
        encryptedAccessToken TEXT,
        encryptedMdAccessToken TEXT,
        tokenExpiresAt TIMESTAMP NULL,
        encryptionKeyId VARCHAR(64),
        encryptionNonce TEXT,
        isActive BOOLEAN DEFAULT TRUE NOT NULL,
        lastConnected TIMESTAMP NULL,
        connectionStatus ENUM('connected', 'disconnected', 'error') DEFAULT 'disconnected',
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP NOT NULL
      )
    `);
    console.log("[Migration] tradovate_accounts table ready");

    // Create ip_whitelist table
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS ip_whitelist (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        ipAddress VARCHAR(45) NOT NULL,
        cidrRange VARCHAR(49),
        description VARCHAR(255),
        isActive BOOLEAN DEFAULT TRUE NOT NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      )
    `);
    console.log("[Migration] ip_whitelist table ready");

    // Create webhooks table
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS webhooks (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        tradovateAccountId INT NOT NULL,
        webhookToken VARCHAR(64) NOT NULL UNIQUE,
        strategyName VARCHAR(128) NOT NULL,
        strategyDescription TEXT,
        symbolOverride VARCHAR(32),
        defaultQuantity INT DEFAULT 1,
        useAlertQuantity BOOLEAN DEFAULT TRUE NOT NULL,
        maxQuantity INT,
        orderType ENUM('market', 'limit', 'stop', 'stop_limit') DEFAULT 'market',
        requireIpWhitelist BOOLEAN DEFAULT FALSE NOT NULL,
        requireSignature BOOLEAN DEFAULT FALSE NOT NULL,
        webhookSignatureKey TEXT,
        isActive BOOLEAN DEFAULT TRUE NOT NULL,
        totalExecutions INT DEFAULT 0,
        successfulExecutions INT DEFAULT 0,
        failedExecutions INT DEFAULT 0,
        lastExecutedAt TIMESTAMP NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP NOT NULL
      )
    `);
    console.log("[Migration] webhooks table ready");

    // Create trade_executions table
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS trade_executions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        webhookId INT NOT NULL,
        userId INT NOT NULL,
        tradovateAccountId INT NOT NULL,
        rawPayload TEXT,
        ticker VARCHAR(32),
        action ENUM('buy', 'sell'),
        sentiment VARCHAR(32),
        quantity INT,
        alertPrice TEXT,
        alertTime VARCHAR(64),
        tradovateOrderId BIGINT,
        tradovateSymbol VARCHAR(32),
        orderType VARCHAR(32),
        orderStatus VARCHAR(32),
        filledQuantity INT,
        filledPrice TEXT,
        executionStatus ENUM('pending', 'sent', 'filled', 'rejected', 'error') DEFAULT 'pending',
        errorMessage TEXT,
        sourceIp VARCHAR(45),
        signatureValid BOOLEAN,
        receivedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        sentToTradovateAt TIMESTAMP NULL,
        completedAt TIMESTAMP NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      )
    `);
    console.log("[Migration] trade_executions table ready");

    // Create encryption_keys table
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS encryption_keys (
        id INT AUTO_INCREMENT PRIMARY KEY,
        keyId VARCHAR(64) NOT NULL UNIQUE,
        algorithm ENUM('kyber512', 'kyber768', 'kyber1024', 'dilithium2', 'dilithium3', 'dilithium5') NOT NULL,
        encryptedPrivateKey TEXT,
        publicKey TEXT,
        purpose ENUM('encryption', 'signing') NOT NULL,
        isActive BOOLEAN DEFAULT TRUE NOT NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        expiresAt TIMESTAMP NULL,
        rotatedAt TIMESTAMP NULL
      )
    `);
    console.log("[Migration] encryption_keys table ready");

    // Create audit_logs table
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT,
        eventType ENUM(
          'login', 'logout', 'login_failed',
          '2fa_enabled', '2fa_disabled', '2fa_verified', '2fa_failed',
          'device_trusted', 'device_removed',
          'account_connected', 'account_disconnected',
          'webhook_created', 'webhook_deleted', 'webhook_executed',
          'ip_whitelisted', 'ip_removed',
          'trade_placed', 'trade_failed',
          'key_rotated', 'settings_changed'
        ) NOT NULL,
        description TEXT,
        metadata JSON,
        ipAddress VARCHAR(45),
        userAgent TEXT,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      )
    `);
    console.log("[Migration] audit_logs table ready");

    // Create security_settings table
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS security_settings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL UNIQUE,
        enforceIpWhitelist BOOLEAN DEFAULT FALSE NOT NULL,
        allowTradingViewIps BOOLEAN DEFAULT TRUE NOT NULL,
        require2faForTrades BOOLEAN DEFAULT FALSE NOT NULL,
        require2faForSettings BOOLEAN DEFAULT TRUE NOT NULL,
        sessionTimeoutMinutes INT DEFAULT 60,
        notifyOnTrade BOOLEAN DEFAULT TRUE NOT NULL,
        notifyOnLogin BOOLEAN DEFAULT TRUE NOT NULL,
        notifyOnError BOOLEAN DEFAULT TRUE NOT NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP NOT NULL
      )
    `);
    console.log("[Migration] security_settings table ready");

    // Add risk management columns to tradovate_accounts
    try {
      const [columns] = await db.execute(sql`SHOW COLUMNS FROM tradovate_accounts LIKE 'accountType'`);
      if (!columns || (Array.isArray(columns) && columns.length === 0)) {
        await db.execute(sql`ALTER TABLE tradovate_accounts ADD COLUMN accountType VARCHAR(32) DEFAULT 'Simulation'`);
        console.log("[Migration] Added accountType column to tradovate_accounts");
      }
    } catch (e) {
      console.log("[Migration] accountType column check/add failed:", e);
    }

    // Create risk_settings table
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS risk_settings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        tradovateAccountId INT NOT NULL,
        dailyLossLimit DECIMAL(15,2) DEFAULT NULL,
        maxDrawdown DECIMAL(15,2) DEFAULT NULL,
        maxPositionSize INT DEFAULT NULL,
        killSwitchActive BOOLEAN DEFAULT FALSE NOT NULL,
        killSwitchReason VARCHAR(255),
        killSwitchActivatedAt TIMESTAMP NULL,
        peakBalance DECIMAL(15,2) DEFAULT NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP NOT NULL,
        UNIQUE KEY unique_account (tradovateAccountId)
      )
    `);
    console.log("[Migration] risk_settings table ready");

    // Add unique constraint to tradovateAccountId if it doesn't exist
    try {
      await db.execute(sql\`
        ALTER TABLE risk_settings 
        ADD UNIQUE KEY unique_account (tradovateAccountId)
      \`);
      console.log("[Migration] Added unique constraint to risk_settings.tradovateAccountId");
    } catch (e: any) {
      // Ignore error if constraint already exists (error code 1061)
      if (e.code !== 'ER_DUP_KEYNAME' && !e.message?.includes('Duplicate key name')) {
        console.log("[Migration] unique_account constraint already exists or failed:", e.message);
      }
    }


    // Create daily_performance table
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS daily_performance (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        tradovateAccountId INT NOT NULL,
        tradeDate DATE NOT NULL,
        startingBalance DECIMAL(15,2),
        endingBalance DECIMAL(15,2),
        realizedPnl DECIMAL(15,2) DEFAULT 0,
        unrealizedPnl DECIMAL(15,2) DEFAULT 0,
        totalPnl DECIMAL(15,2) DEFAULT 0,
        tradesExecuted INT DEFAULT 0,
        winningTrades INT DEFAULT 0,
        losingTrades INT DEFAULT 0,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP NOT NULL,
        UNIQUE KEY unique_daily (tradovateAccountId, tradeDate)
      )
    `);
    console.log("[Migration] daily_performance table ready");

    // Clean up duplicate tradovate_accounts (keep only the most recent one for each userId + tradovateAccountId)
    try {
      await db.execute(sql`
        DELETE t1 FROM tradovate_accounts t1
        INNER JOIN tradovate_accounts t2
        WHERE t1.id < t2.id
        AND t1.userId = t2.userId
        AND t1.tradovateAccountId = t2.tradovateAccountId
      `);
      console.log("[Migration] Cleaned up duplicate tradovate_accounts");
    } catch (e) {
      console.log("[Migration] Duplicate cleanup failed (may be no duplicates):", e);
    }

    // Update audit_logs enum to include new event types
    try {
      await db.execute(sql`
        ALTER TABLE audit_logs MODIFY COLUMN eventType ENUM(
          'login', 'logout', 'login_failed',
          '2fa_enabled', '2fa_disabled', '2fa_verified', '2fa_failed',
          'device_trusted', 'device_removed',
          'account_connected', 'account_disconnected',
          'webhook_created', 'webhook_deleted', 'webhook_executed',
          'ip_whitelisted', 'ip_removed',
          'trade_placed', 'trade_failed',
          'key_rotated', 'settings_changed',
          'kill_switch_activated', 'kill_switch_deactivated',
          'daily_loss_limit_hit', 'max_drawdown_hit',
          'risk_settings_updated'
        ) NOT NULL
      `);
      console.log("[Migration] Updated audit_logs eventType enum");
    } catch (e) {
      console.log("[Migration] audit_logs enum update failed (may already be updated):", e);
    }

    // ============================================================================
    // NinjaTrader Tables
    // ============================================================================
    
    // Create ninjatrader_brokers table
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS ninjatrader_brokers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        brokerName VARCHAR(128) NOT NULL,
        accountName VARCHAR(128),
        apiKey VARCHAR(64) NOT NULL UNIQUE,
        apiKeyHash VARCHAR(128),
        environment ENUM('demo', 'live') DEFAULT 'demo' NOT NULL,
        pollingIntervalMs INT DEFAULT 500,
        maxSignalAgeSeconds INT DEFAULT 30,
        isActive BOOLEAN DEFAULT TRUE NOT NULL,
        lastPolledAt TIMESTAMP NULL,
        lastExecutedAt TIMESTAMP NULL,
        connectionStatus ENUM('connected', 'disconnected', 'error') DEFAULT 'disconnected',
        totalSignalsReceived INT DEFAULT 0,
        totalSignalsExecuted INT DEFAULT 0,
        totalSignalsFailed INT DEFAULT 0,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP NOT NULL
      )
    `);
    console.log("[Migration] ninjatrader_brokers table ready");

    // Create ninjatrader_signals table
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS ninjatrader_signals (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        brokerId INT NOT NULL,
        webhookId INT,
        signalId VARCHAR(64) NOT NULL UNIQUE,
        action ENUM('buy', 'sell', 'close', 'cancel') NOT NULL,
        symbol VARCHAR(32) NOT NULL,
        ninjatraderSymbol VARCHAR(32),
        quantity INT NOT NULL DEFAULT 1,
        orderType ENUM('market', 'limit', 'stop', 'stop_limit') DEFAULT 'market',
        limitPrice TEXT,
        stopPrice TEXT,
        rawPayload TEXT,
        alertPrice TEXT,
        alertTime VARCHAR(64),
        status ENUM('pending', 'delivered', 'acknowledged', 'executing', 'filled', 'partial', 'rejected', 'expired', 'cancelled', 'error') DEFAULT 'pending' NOT NULL,
        ninjatraderOrderId VARCHAR(64),
        filledQuantity INT,
        filledPrice TEXT,
        executionTime TIMESTAMP NULL,
        errorMessage TEXT,
        retryCount INT DEFAULT 0,
        maxRetries INT DEFAULT 3,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        deliveredAt TIMESTAMP NULL,
        acknowledgedAt TIMESTAMP NULL,
        completedAt TIMESTAMP NULL,
        expiresAt TIMESTAMP NULL
      )
    `);
    console.log("[Migration] ninjatrader_signals table ready");

    // Create ninjatrader_webhooks table
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS ninjatrader_webhooks (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        brokerId INT NOT NULL,
        webhookToken VARCHAR(64) NOT NULL UNIQUE,
        strategyName VARCHAR(128) NOT NULL,
        strategyDescription TEXT,
        symbolOverride VARCHAR(32),
        defaultQuantity INT DEFAULT 1,
        useAlertQuantity BOOLEAN DEFAULT TRUE NOT NULL,
        maxQuantity INT,
        orderType ENUM('market', 'limit', 'stop', 'stop_limit') DEFAULT 'market',
        isActive BOOLEAN DEFAULT TRUE NOT NULL,
        totalExecutions INT DEFAULT 0,
        successfulExecutions INT DEFAULT 0,
        failedExecutions INT DEFAULT 0,
        lastExecutedAt TIMESTAMP NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP NOT NULL
      )
    `);
    console.log("[Migration] ninjatrader_webhooks table ready");

    // ============================================================================
    // NinjaTrader Performance Indexes
    // ============================================================================
    
    // Index for fast broker authentication by API key
    try {
      await db.execute(sql`
        CREATE INDEX idx_nt_brokers_apikey_active 
        ON ninjatrader_brokers (apiKey, isActive)
      `);
      console.log("[Migration] Created idx_nt_brokers_apikey_active");
    } catch (e: any) {
      if (!e.message?.includes('Duplicate')) {
        console.log("[Migration] idx_nt_brokers_apikey_active already exists or failed");
      }
    }

    // Composite index for signal polling: (brokerId, status, expiresAt)
    try {
      await db.execute(sql`
        CREATE INDEX idx_nt_signals_poll 
        ON ninjatrader_signals (brokerId, status, expiresAt)
      `);
      console.log("[Migration] Created idx_nt_signals_poll");
    } catch (e: any) {
      if (!e.message?.includes('Duplicate')) {
        console.log("[Migration] idx_nt_signals_poll already exists or failed");
      }
    }

    // Index for ordered signal retrieval: (brokerId, status, createdAt)
    try {
      await db.execute(sql`
        CREATE INDEX idx_nt_signals_ordered 
        ON ninjatrader_signals (brokerId, status, createdAt)
      `);
      console.log("[Migration] Created idx_nt_signals_ordered");
    } catch (e: any) {
      if (!e.message?.includes('Duplicate')) {
        console.log("[Migration] idx_nt_signals_ordered already exists or failed");
      }
    }

    // Index for expiration cleanup
    try {
      await db.execute(sql`
        CREATE INDEX idx_nt_signals_expires 
        ON ninjatrader_signals (status, expiresAt)
      `);
      console.log("[Migration] Created idx_nt_signals_expires");
    } catch (e: any) {
      if (!e.message?.includes('Duplicate')) {
        console.log("[Migration] idx_nt_signals_expires already exists or failed");
      }
    }

    // Index for webhook token lookup
    try {
      await db.execute(sql`
        CREATE INDEX idx_nt_webhooks_token 
        ON ninjatrader_webhooks (webhookToken, isActive)
      `);
      console.log("[Migration] Created idx_nt_webhooks_token");
    } catch (e: any) {
      if (!e.message?.includes('Duplicate')) {
        console.log("[Migration] idx_nt_webhooks_token already exists or failed");
      }
    }

    console.log("[Migration] All database migrations completed successfully");
  } catch (error) {
    console.error("[Migration] Failed to run migrations:", error);
    // Don't throw - let the app continue even if migrations fail
  }
}
