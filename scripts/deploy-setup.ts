/**
 * Deployment Setup Script
 * 
 * Run this script on Railway to:
 * 1. Run database migrations
 * 2. Seed whitelist users
 * 3. Set admin access
 * 
 * Usage: npx ts-node scripts/deploy-setup.ts
 */

import mysql from 'mysql2/promise';

const DATABASE_URL = process.env.DATABASE_URL || '';

// Parse DATABASE_URL
function parseDbUrl(url: string) {
  const match = url.match(/mysql:\/\/([^:]+):([^@]+)@([^:]+):(\d+)\/(.+)/);
  if (!match) throw new Error('Invalid DATABASE_URL');
  return {
    user: match[1],
    password: match[2],
    host: match[3],
    port: parseInt(match[4]),
    database: match[5],
  };
}

// Whitelist emails
const WHITELIST_EMAILS = [
  { email: 'mtmglobalsolutionsllc@gmail.com', reason: 'Founding partner - MTM Global Solutions' },
  { email: 'popstradesfutures@gmail.com', reason: 'Founding partner' },
  { email: 'toshtradesfutures@gmail.com', reason: 'Founding partner' },
  { email: 'kriztradesfutures@gmail.com', reason: 'Founding partner' },
  { email: 'pilottradesfutures@gmail.com', reason: 'Founding partner' },
  { email: 'bradmlawrence@gmail.com', reason: 'Founding partner' },
];

// Admin email (update this to your email)
const ADMIN_EMAIL = 'mtmglobalsolutionsllc@gmail.com';

async function main() {
  if (!DATABASE_URL) {
    console.error('DATABASE_URL environment variable is required');
    process.exit(1);
  }

  const dbConfig = parseDbUrl(DATABASE_URL);
  console.log(`Connecting to database at ${dbConfig.host}:${dbConfig.port}...`);

  const connection = await mysql.createConnection({
    host: dbConfig.host,
    port: dbConfig.port,
    user: dbConfig.user,
    password: dbConfig.password,
    database: dbConfig.database,
    multipleStatements: true,
  });

  console.log('Connected to database!');

  try {
    // Step 1: Run migration - add new columns if they don't exist
    console.log('\n=== Step 1: Running database migration ===');
    
    // Check if columns exist
    const [columns] = await connection.execute(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS 
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users' AND COLUMN_NAME = 'personalEmail'`,
      [dbConfig.database]
    ) as any;

    if (columns.length === 0) {
      console.log('Adding new columns to users table...');
      
      await connection.execute(`
        ALTER TABLE users 
        ADD COLUMN IF NOT EXISTS personalEmail VARCHAR(255) NULL,
        ADD COLUMN IF NOT EXISTS personalEmailVerified BOOLEAN DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS personalEmailVerifiedAt DATETIME NULL,
        ADD COLUMN IF NOT EXISTS emailPreferences JSON NULL,
        ADD COLUMN IF NOT EXISTS isLifetimeWhitelisted BOOLEAN DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS whitelistedAt DATETIME NULL,
        ADD COLUMN IF NOT EXISTS whitelistedReason VARCHAR(255) NULL
      `);
      
      console.log('Migration completed!');
    } else {
      console.log('Columns already exist, skipping migration.');
    }

    // Step 2: Seed whitelist users
    console.log('\n=== Step 2: Seeding whitelist users ===');
    
    for (const { email, reason } of WHITELIST_EMAILS) {
      // Check if user exists
      const [existingUsers] = await connection.execute(
        'SELECT id, email, isLifetimeWhitelisted FROM users WHERE email = ? OR personalEmail = ?',
        [email, email]
      ) as any;

      if (existingUsers.length > 0) {
        // Update existing user
        const user = existingUsers[0];
        if (!user.isLifetimeWhitelisted) {
          await connection.execute(
            `UPDATE users SET 
              isLifetimeWhitelisted = TRUE, 
              whitelistedAt = NOW(), 
              whitelistedReason = ?
            WHERE id = ?`,
            [reason, user.id]
          );
          console.log(`✓ Updated existing user: ${email}`);
        } else {
          console.log(`- Already whitelisted: ${email}`);
        }
      } else {
        // Create placeholder for future user
        await connection.execute(
          `INSERT INTO users (openId, email, isLifetimeWhitelisted, whitelistedAt, whitelistedReason, createdAt)
           VALUES (?, ?, TRUE, NOW(), ?, NOW())
           ON DUPLICATE KEY UPDATE 
             isLifetimeWhitelisted = TRUE,
             whitelistedAt = NOW(),
             whitelistedReason = VALUES(whitelistedReason)`,
          [`whitelist_${email.toLowerCase()}`, email, reason]
        );
        console.log(`✓ Created whitelist placeholder: ${email}`);
      }
    }

    // Step 3: Set admin access
    console.log('\n=== Step 3: Setting admin access ===');
    
    const [adminUsers] = await connection.execute(
      'SELECT id, email, role FROM users WHERE email = ? OR personalEmail = ?',
      [ADMIN_EMAIL, ADMIN_EMAIL]
    ) as any;

    if (adminUsers.length > 0) {
      const adminUser = adminUsers[0];
      if (adminUser.role !== 'admin') {
        await connection.execute(
          'UPDATE users SET role = ? WHERE id = ?',
          ['admin', adminUser.id]
        );
        console.log(`✓ Admin access granted to: ${ADMIN_EMAIL}`);
      } else {
        console.log(`- Already admin: ${ADMIN_EMAIL}`);
      }
    } else {
      console.log(`⚠ Admin user not found: ${ADMIN_EMAIL}`);
      console.log('  They will need to sign in first, then run this script again.');
    }

    // Step 4: Verify setup
    console.log('\n=== Step 4: Verification ===');
    
    const [whitelistedCount] = await connection.execute(
      'SELECT COUNT(*) as count FROM users WHERE isLifetimeWhitelisted = TRUE'
    ) as any;
    
    const [adminCount] = await connection.execute(
      "SELECT COUNT(*) as count FROM users WHERE role = 'admin'"
    ) as any;

    console.log(`Whitelisted users: ${whitelistedCount[0].count}`);
    console.log(`Admin users: ${adminCount[0].count}`);

    console.log('\n=== Setup Complete! ===');
    console.log('Next steps:');
    console.log('1. Access admin hub at: https://tradehook.org/admin');
    console.log('2. Configure SMTP for email notifications (optional)');
    
  } catch (error) {
    console.error('Error during setup:', error);
    throw error;
  } finally {
    await connection.end();
  }
}

main().catch(console.error);
