/**
 * Migration: Add optimized indexes for NinjaTrader tables
 * 
 * These indexes are designed to optimize the poll endpoint performance:
 * 1. Composite index on (brokerId, status, expiresAt) for efficient signal lookup
 * 2. Index on apiKey for fast authentication
 * 3. Index on (brokerId, status, createdAt) for ordered signal retrieval
 */

import { getDb } from '../db';

export async function addNinjaTraderIndexes() {
  const db = await getDb();
  if (!db) {
    console.error('[Migration] Database not available');
    return false;
  }

  const connection = (db as any).session?.client;
  if (!connection) {
    console.error('[Migration] Could not get database connection');
    return false;
  }

  try {
    console.log('[Migration] Adding NinjaTrader performance indexes...');

    // Index for fast broker authentication by API key
    await connection.execute(`
      CREATE INDEX IF NOT EXISTS idx_nt_brokers_apikey_active 
      ON ninjatrader_brokers (apiKey, isActive)
    `).catch((e: any) => {
      if (!e.message.includes('Duplicate')) throw e;
      console.log('[Migration] Index idx_nt_brokers_apikey_active already exists');
    });

    // Composite index for signal polling: (brokerId, status, expiresAt)
    await connection.execute(`
      CREATE INDEX IF NOT EXISTS idx_nt_signals_poll 
      ON ninjatrader_signals (brokerId, status, expiresAt)
    `).catch((e: any) => {
      if (!e.message.includes('Duplicate')) throw e;
      console.log('[Migration] Index idx_nt_signals_poll already exists');
    });

    // Index for ordered signal retrieval: (brokerId, status, createdAt)
    await connection.execute(`
      CREATE INDEX IF NOT EXISTS idx_nt_signals_ordered 
      ON ninjatrader_signals (brokerId, status, createdAt)
    `).catch((e: any) => {
      if (!e.message.includes('Duplicate')) throw e;
      console.log('[Migration] Index idx_nt_signals_ordered already exists');
    });

    // Index for expiration cleanup
    await connection.execute(`
      CREATE INDEX IF NOT EXISTS idx_nt_signals_expires 
      ON ninjatrader_signals (status, expiresAt)
    `).catch((e: any) => {
      if (!e.message.includes('Duplicate')) throw e;
      console.log('[Migration] Index idx_nt_signals_expires already exists');
    });

    // Index for webhook token lookup
    await connection.execute(`
      CREATE INDEX IF NOT EXISTS idx_nt_webhooks_token 
      ON ninjatrader_webhooks (webhookToken, isActive)
    `).catch((e: any) => {
      if (!e.message.includes('Duplicate')) throw e;
      console.log('[Migration] Index idx_nt_webhooks_token already exists');
    });

    console.log('[Migration] NinjaTrader indexes added successfully');
    return true;
  } catch (error) {
    console.error('[Migration] Error adding NinjaTrader indexes:', error);
    return false;
  }
}
