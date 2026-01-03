-- Migration: Add email whitelist and personal email fields to users table
-- This migration adds support for:
-- 1. Personal email addresses (separate from Tradovate account email)
-- 2. Lifetime whitelist functionality for VIP users
-- 3. Email notification preferences

-- Add new columns to users table
ALTER TABLE `users` 
ADD COLUMN `personal_email` VARCHAR(255) NULL AFTER `email`,
ADD COLUMN `personal_email_verified` BOOLEAN DEFAULT FALSE AFTER `personal_email`,
ADD COLUMN `personal_email_verified_at` TIMESTAMP NULL AFTER `personal_email_verified`,
ADD COLUMN `email_verification_token` VARCHAR(255) NULL AFTER `personal_email_verified_at`,
ADD COLUMN `email_verification_expires` TIMESTAMP NULL AFTER `email_verification_token`,
ADD COLUMN `is_lifetime_whitelisted` BOOLEAN DEFAULT FALSE AFTER `email_verification_expires`,
ADD COLUMN `whitelisted_at` TIMESTAMP NULL AFTER `is_lifetime_whitelisted`,
ADD COLUMN `whitelisted_reason` VARCHAR(255) NULL AFTER `whitelisted_at`,
ADD COLUMN `email_renewal_reminders` BOOLEAN DEFAULT TRUE AFTER `whitelisted_reason`,
ADD COLUMN `email_expiration_alerts` BOOLEAN DEFAULT TRUE AFTER `email_renewal_reminders`,
ADD COLUMN `email_marketing` BOOLEAN DEFAULT FALSE AFTER `email_expiration_alerts`;

-- Create index for email lookups
CREATE INDEX `idx_users_personal_email` ON `users` (`personal_email`);
CREATE INDEX `idx_users_whitelisted` ON `users` (`is_lifetime_whitelisted`);

-- Insert whitelisted users (these will be matched when they sign up)
-- Using placeholder openId that will be merged on actual signup
INSERT INTO `users` (`open_id`, `email`, `is_lifetime_whitelisted`, `whitelisted_at`, `whitelisted_reason`) VALUES
('whitelist_mtmglobalsolutionsllc@gmail.com', 'mtmglobalsolutionsllc@gmail.com', TRUE, NOW(), 'Founding partner - lifetime access'),
('whitelist_popstradesfutures@gmail.com', 'popstradesfutures@gmail.com', TRUE, NOW(), 'Founding partner - lifetime access'),
('whitelist_toshtradesfutures@gmail.com', 'toshtradesfutures@gmail.com', TRUE, NOW(), 'Founding partner - lifetime access'),
('whitelist_kriztradesfutures@gmail.com', 'kriztradesfutures@Gmail.com', TRUE, NOW(), 'Founding partner - lifetime access'),
('whitelist_pilottradesfutures@gmail.com', 'pilottradesfutures@gmail.com', TRUE, NOW(), 'Founding partner - lifetime access'),
('whitelist_bradmlawrence@gmail.com', 'bradmlawrence@gmail.com', TRUE, NOW(), 'Founding partner - lifetime access');
