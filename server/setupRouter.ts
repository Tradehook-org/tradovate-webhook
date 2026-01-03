import { Router, Request, Response } from 'express';
import { getDb } from './db';
import { users } from '../drizzle/schema';
import { eq, sql } from 'drizzle-orm';
import { logger } from './_core/logger';

const router = Router();

// One-time setup endpoint - should be called once after deployment
// This endpoint sets up the admin user and whitelists founding partners
router.post('/api/setup/initialize', async (req: Request, res: Response) => {
  try {
    const { setupKey } = req.body;
    
    // Simple security - require a setup key that matches an env variable
    const expectedKey = process.env.SETUP_KEY || 'tradehook-setup-2024';
    if (setupKey !== expectedKey) {
      return res.status(403).json({ error: 'Invalid setup key' });
    }
    
    const db = await getDb();
    const results: string[] = [];
    
    // Step 1: Add missing columns if they don't exist
    try {
      await db.execute(sql`
        ALTER TABLE users 
        ADD COLUMN IF NOT EXISTS isLifetimeWhitelisted BOOLEAN DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS whitelistedAt TIMESTAMP NULL,
        ADD COLUMN IF NOT EXISTS whitelistedReason VARCHAR(255) NULL
      `);
      results.push('Added whitelist columns to users table');
    } catch (alterError: any) {
      // Column might already exist, that's OK
      if (!alterError.message?.includes('Duplicate column')) {
        results.push(`Column alter note: ${alterError.message}`);
      }
    }
    
    // Step 2: Set user ID 3 (Macario) as admin
    try {
      await db.update(users)
        .set({ role: 'admin' })
        .where(eq(users.id, 3));
      results.push('Set user ID 3 as admin');
    } catch (adminError: any) {
      results.push(`Admin setup error: ${adminError.message}`);
    }
    
    // Step 3: Whitelist the 6 founding partners using raw SQL
    const whitelistEmails = [
      'mtmglobalsolutionsllc@gmail.com',
      'popstradesfutures@gmail.com',
      'toshtradesfutures@gmail.com',
      'kriztradesfutures@gmail.com',
      'pilottradesfutures@gmail.com',
      'bradmlawrence@gmail.com'
    ];
    
    for (const email of whitelistEmails) {
      try {
        await db.execute(sql`
          UPDATE users 
          SET isLifetimeWhitelisted = TRUE,
              whitelistedAt = NOW(),
              whitelistedReason = 'Founding Partner - Lifetime Access'
          WHERE LOWER(email) = LOWER(${email})
        `);
        results.push(`Attempted to whitelist: ${email}`);
      } catch (whitelistError: any) {
        results.push(`Whitelist error for ${email}: ${whitelistError.message}`);
      }
    }
    
    // Step 4: Get summary of changes
    let adminUsers: any[] = [];
    let whitelistedUsers: any[] = [];
    
    try {
      adminUsers = await db.select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role
      }).from(users).where(eq(users.role, 'admin'));
    } catch (e) {
      results.push('Could not fetch admin users');
    }
    
    try {
      // Use raw SQL to check whitelist status
      const whitelistResult = await db.execute(sql`
        SELECT id, name, email, isLifetimeWhitelisted, whitelistedReason 
        FROM users 
        WHERE isLifetimeWhitelisted = TRUE
      `);
      whitelistedUsers = whitelistResult[0] as any[];
    } catch (e) {
      results.push('Could not fetch whitelisted users (columns may not exist yet)');
    }
    
    logger.info('Setup completed successfully');
    
    res.json({
      success: true,
      message: 'Setup completed successfully',
      results,
      adminUsers,
      whitelistedUsers
    });
    
  } catch (error) {
    logger.error(`Setup error: ${error}`);
    res.status(500).json({ error: 'Setup failed', details: String(error) });
  }
});

// Check setup status
router.get('/api/setup/status', async (req: Request, res: Response) => {
  try {
    const db = await getDb();
    
    const adminUsers = await db.select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role
    }).from(users).where(eq(users.role, 'admin'));
    
    let whitelistedUsers: any[] = [];
    try {
      const whitelistResult = await db.execute(sql`
        SELECT id, name, email, isLifetimeWhitelisted 
        FROM users 
        WHERE isLifetimeWhitelisted = TRUE
      `);
      whitelistedUsers = whitelistResult[0] as any[];
    } catch (e) {
      // Columns don't exist yet
    }
    
    res.json({
      adminCount: adminUsers.length,
      whitelistedCount: whitelistedUsers.length,
      adminUsers,
      whitelistedUsers
    });
    
  } catch (error) {
    res.status(500).json({ error: 'Status check failed', details: String(error) });
  }
});

// Run migration to add whitelist columns
router.post('/api/setup/migrate', async (req: Request, res: Response) => {
  try {
    const { setupKey } = req.body;
    
    const expectedKey = process.env.SETUP_KEY || 'tradehook-setup-2024';
    if (setupKey !== expectedKey) {
      return res.status(403).json({ error: 'Invalid setup key' });
    }
    
    const db = await getDb();
    const results: string[] = [];
    
    // Add whitelist columns, email preferences, and risk_settings columns
    const alterStatements = [
      // User table columns
      `ALTER TABLE users ADD COLUMN isLifetimeWhitelisted BOOLEAN DEFAULT FALSE`,
      `ALTER TABLE users ADD COLUMN whitelistedAt TIMESTAMP NULL`,
      `ALTER TABLE users ADD COLUMN whitelistedReason VARCHAR(255) NULL`,
      `ALTER TABLE users ADD COLUMN personalEmail VARCHAR(320) NULL`,
      `ALTER TABLE users ADD COLUMN personalEmailVerified BOOLEAN DEFAULT FALSE`,
      `ALTER TABLE users ADD COLUMN personalEmailVerifiedAt TIMESTAMP NULL`,
      `ALTER TABLE users ADD COLUMN emailPreferences JSON NULL`,
      // Risk settings table columns
      `ALTER TABLE risk_settings ADD COLUMN peakBalance DECIMAL(15,2) DEFAULT NULL`,
      `ALTER TABLE risk_settings ADD COLUMN killSwitchReason VARCHAR(255) NULL`,
      `ALTER TABLE risk_settings ADD COLUMN killSwitchActivatedAt TIMESTAMP NULL`,
    ];
    
    for (const stmt of alterStatements) {
      try {
        await db.execute(sql.raw(stmt));
        results.push(`Success: ${stmt.substring(0, 60)}...`);
      } catch (e: any) {
        if (e.message?.includes('Duplicate column')) {
          results.push(`Column already exists: ${stmt.substring(20, 60)}...`);
        } else {
          results.push(`Error: ${e.message}`);
        }
      }
    }
    
    res.json({ success: true, results });
    
  } catch (error) {
    res.status(500).json({ error: 'Migration failed', details: String(error) });
  }
});

export default router;
