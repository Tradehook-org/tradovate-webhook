-- Migration: Add 'blocked' status to trade_executions executionStatus enum
-- This enables tracking trades blocked by risk management / kill switch
-- Run this BEFORE deploying the updated code

ALTER TABLE trade_executions 
MODIFY COLUMN executionStatus ENUM('pending', 'sent', 'filled', 'rejected', 'error', 'blocked') 
DEFAULT 'pending';
