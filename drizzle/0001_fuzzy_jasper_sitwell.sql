CREATE TABLE `audit_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int,
	`eventType` enum('login','logout','login_failed','2fa_enabled','2fa_disabled','2fa_verified','2fa_failed','device_trusted','device_removed','account_connected','account_disconnected','webhook_created','webhook_deleted','webhook_executed','ip_whitelisted','ip_removed','trade_placed','trade_failed','key_rotated','settings_changed') NOT NULL,
	`description` text,
	`metadata` json,
	`ipAddress` varchar(45),
	`userAgent` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `audit_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `encryption_keys` (
	`id` int AUTO_INCREMENT NOT NULL,
	`keyId` varchar(64) NOT NULL,
	`algorithm` enum('kyber512','kyber768','kyber1024','dilithium2','dilithium3','dilithium5') NOT NULL,
	`encryptedPrivateKey` text,
	`publicKey` text,
	`purpose` enum('encryption','signing') NOT NULL,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`expiresAt` timestamp,
	`rotatedAt` timestamp,
	CONSTRAINT `encryption_keys_id` PRIMARY KEY(`id`),
	CONSTRAINT `encryption_keys_keyId_unique` UNIQUE(`keyId`)
);
--> statement-breakpoint
CREATE TABLE `ip_whitelist` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`ipAddress` varchar(45) NOT NULL,
	`cidrRange` varchar(49),
	`description` varchar(255),
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `ip_whitelist_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `security_settings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`enforceIpWhitelist` boolean NOT NULL DEFAULT false,
	`allowTradingViewIps` boolean NOT NULL DEFAULT true,
	`require2faForTrades` boolean NOT NULL DEFAULT false,
	`require2faForSettings` boolean NOT NULL DEFAULT true,
	`sessionTimeoutMinutes` int DEFAULT 60,
	`notifyOnTrade` boolean NOT NULL DEFAULT true,
	`notifyOnLogin` boolean NOT NULL DEFAULT true,
	`notifyOnError` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `security_settings_id` PRIMARY KEY(`id`),
	CONSTRAINT `security_settings_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE TABLE `trade_executions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`webhookId` int NOT NULL,
	`userId` int NOT NULL,
	`tradovateAccountId` int NOT NULL,
	`rawPayload` text,
	`ticker` varchar(32),
	`action` enum('buy','sell'),
	`sentiment` varchar(32),
	`quantity` int,
	`alertPrice` text,
	`alertTime` varchar(64),
	`tradovateOrderId` bigint,
	`tradovateSymbol` varchar(32),
	`orderType` varchar(32),
	`orderStatus` varchar(32),
	`filledQuantity` int,
	`filledPrice` text,
	`executionStatus` enum('pending','sent','filled','rejected','error') DEFAULT 'pending',
	`errorMessage` text,
	`sourceIp` varchar(45),
	`signatureValid` boolean,
	`receivedAt` timestamp NOT NULL DEFAULT (now()),
	`sentToTradovateAt` timestamp,
	`completedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `trade_executions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `tradovate_accounts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`tradovateUserId` int,
	`tradovateAccountId` int,
	`accountName` varchar(64),
	`accountSpec` varchar(64),
	`environment` enum('demo','live') NOT NULL,
	`encryptedApiKey` text,
	`encryptedApiSecret` text,
	`encryptedUsername` text,
	`encryptedPassword` text,
	`encryptedAccessToken` text,
	`encryptedMdAccessToken` text,
	`tokenExpiresAt` timestamp,
	`encryptionKeyId` varchar(64),
	`encryptionNonce` text,
	`isActive` boolean NOT NULL DEFAULT true,
	`lastConnected` timestamp,
	`connectionStatus` enum('connected','disconnected','error') DEFAULT 'disconnected',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `tradovate_accounts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `trusted_devices` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`deviceFingerprint` varchar(128) NOT NULL,
	`deviceName` varchar(255),
	`userAgent` text,
	`ipAddress` varchar(45),
	`lastUsed` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`isActive` boolean NOT NULL DEFAULT true,
	CONSTRAINT `trusted_devices_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `verification_codes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`code` varchar(10) NOT NULL,
	`type` enum('email','totp','backup') NOT NULL,
	`expiresAt` timestamp NOT NULL,
	`used` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `verification_codes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `webhooks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`tradovateAccountId` int NOT NULL,
	`webhookToken` varchar(64) NOT NULL,
	`strategyName` varchar(128) NOT NULL,
	`strategyDescription` text,
	`symbolOverride` varchar(32),
	`defaultQuantity` int DEFAULT 1,
	`useAlertQuantity` boolean NOT NULL DEFAULT true,
	`maxQuantity` int,
	`orderType` enum('market','limit','stop','stop_limit') DEFAULT 'market',
	`requireIpWhitelist` boolean NOT NULL DEFAULT false,
	`requireSignature` boolean NOT NULL DEFAULT false,
	`webhookSignatureKey` text,
	`isActive` boolean NOT NULL DEFAULT true,
	`totalExecutions` int DEFAULT 0,
	`successfulExecutions` int DEFAULT 0,
	`failedExecutions` int DEFAULT 0,
	`lastExecutedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `webhooks_id` PRIMARY KEY(`id`),
	CONSTRAINT `webhooks_webhookToken_unique` UNIQUE(`webhookToken`)
);
--> statement-breakpoint
ALTER TABLE `users` ADD `twoFactorEnabled` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `twoFactorSecret` text;--> statement-breakpoint
ALTER TABLE `users` ADD `pqPublicKey` text;--> statement-breakpoint
ALTER TABLE `users` ADD `dilithiumPublicKey` text;