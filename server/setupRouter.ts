import { Router, Request, Response } from 'express';
import { getDb } from './db';
import { users } from '../drizzle/schema';
import { eq, or, sql } from 'drizzle-orm';
import { logInfo, logError } from './_core/logger';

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
    
    // 1. Set user ID 3 (Macario) as admin
    const adminResult = await db.update(users)
      .set({ role: 'admin' })
      .where(eq(users.id, 3));
    results.push('Set user ID 3 as admin');
    
    // 2. Whitelist the 6 founding partners
    const whitelistEmails = [
      'mtmglobalsolutionsllc@gmail.com',
      'popstradesfutures@gmail.com',
      'toshtradesfutures@gmail.com',
      'kriztradesfutures@gmail.com',
      'pilottradesfutures@gmail.com',
      'bradmlawrence@gmail.com'
    ];
    
    for (const email of whitelistEmails) {
      // Use case-insensitive matching
      const updateResult = await db.update(users)
        .set({
          isLifetimeWhitelisted: true,
          whitelistedAt: new Date(),
          whitelistedReason: 'Founding Partner - Lifetime Access'
        })
        .where(sql`LOWER(${users.email}) = LOWER(${email})`);
      results.push(`Attempted to whitelist: ${email}`);
    }
    
    // 3. Get summary of changes
    const adminUsers = await db.select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role
    }).from(users).where(eq(users.role, 'admin'));
    
    const whitelistedUsers = await db.select({
      id: users.id,
      name: users.name,
      email: users.email,
      isLifetimeWhitelisted: users.isLifetimeWhitelisted,
      whitelistedReason: users.whitelistedReason
    }).from(users).where(eq(users.isLifetimeWhitelisted, true));
    
    logInfo('Setup completed successfully');
    
    res.json({
      success: true,
      message: 'Setup completed successfully',
      results,
      adminUsers,
      whitelistedUsers
    });
    
  } catch (error) {
    logError(`Setup error: ${error}`);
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
    
    const whitelistedUsers = await db.select({
      id: users.id,
      name: users.name,
      email: users.email,
      isLifetimeWhitelisted: users.isLifetimeWhitelisted
    }).from(users).where(eq(users.isLifetimeWhitelisted, true));
    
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

export default router;
