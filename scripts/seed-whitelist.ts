/**
 * Seed Whitelist Script
 * 
 * This script adds the founding partners to the lifetime whitelist.
 * Run with: npx ts-node scripts/seed-whitelist.ts
 */

import mysql from 'mysql2/promise';
import * as dotenv from 'dotenv';

dotenv.config();

const WHITELISTED_EMAILS = [
  { email: 'mtmglobalsolutionsllc@gmail.com', reason: 'Founding partner - lifetime access' },
  { email: 'popstradesfutures@gmail.com', reason: 'Founding partner - lifetime access' },
  { email: 'toshtradesfutures@gmail.com', reason: 'Founding partner - lifetime access' },
  { email: 'kriztradesfutures@Gmail.com', reason: 'Founding partner - lifetime access' },
  { email: 'pilottradesfutures@gmail.com', reason: 'Founding partner - lifetime access' },
  { email: 'bradmlawrence@gmail.com', reason: 'Founding partner - lifetime access' },
];

async function seedWhitelist() {
  const connection = await mysql.createConnection(process.env.DATABASE_URL!);
  
  console.log('🌱 Seeding whitelist...\n');
  
  for (const { email, reason } of WHITELISTED_EMAILS) {
    const normalizedEmail = email.toLowerCase();
    
    // Check if user already exists
    const [existingUsers] = await connection.execute(
      'SELECT id, email, isLifetimeWhitelisted FROM users WHERE LOWER(email) = ? OR LOWER(personalEmail) = ?',
      [normalizedEmail, normalizedEmail]
    ) as any[];
    
    if (existingUsers.length > 0) {
      const user = existingUsers[0];
      if (user.isLifetimeWhitelisted) {
        console.log(`✅ ${email} - Already whitelisted`);
      } else {
        // Update existing user to be whitelisted
        await connection.execute(
          'UPDATE users SET isLifetimeWhitelisted = TRUE, whitelistedAt = NOW(), whitelistedReason = ? WHERE id = ?',
          [reason, user.id]
        );
        console.log(`🔄 ${email} - Updated to whitelisted`);
      }
    } else {
      // Create placeholder user for future signup
      const openId = `whitelist_${normalizedEmail}`;
      
      // Check if placeholder already exists
      const [existingPlaceholder] = await connection.execute(
        'SELECT id FROM users WHERE openId = ?',
        [openId]
      ) as any[];
      
      if (existingPlaceholder.length > 0) {
        console.log(`✅ ${email} - Placeholder already exists`);
      } else {
        await connection.execute(
          `INSERT INTO users (openId, email, isLifetimeWhitelisted, whitelistedAt, whitelistedReason) 
           VALUES (?, ?, TRUE, NOW(), ?)`,
          [openId, email, reason]
        );
        console.log(`➕ ${email} - Created whitelist placeholder`);
      }
    }
  }
  
  console.log('\n✨ Whitelist seeding complete!');
  
  // Show summary
  const [whitelistedCount] = await connection.execute(
    'SELECT COUNT(*) as count FROM users WHERE isLifetimeWhitelisted = TRUE'
  ) as any[];
  
  console.log(`\n📊 Total whitelisted users: ${whitelistedCount[0].count}`);
  
  await connection.end();
}

seedWhitelist().catch(console.error);
