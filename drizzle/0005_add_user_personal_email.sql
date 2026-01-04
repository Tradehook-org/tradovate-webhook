-- Migration: Add personalEmail and related columns to users table
-- Run this BEFORE deploying the updated code

ALTER TABLE users 
ADD COLUMN personalEmail VARCHAR(320) NULL,
ADD COLUMN personalEmailVerified BOOLEAN DEFAULT FALSE,
ADD COLUMN personalEmailVerifiedAt TIMESTAMP NULL,
ADD COLUMN isLifetimeWhitelisted BOOLEAN DEFAULT FALSE,
ADD COLUMN tradovateUserId VARCHAR(64) NULL;
