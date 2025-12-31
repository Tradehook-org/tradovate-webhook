import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";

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

    // Add passwordHash column if it doesn't exist
    try {
      await db.execute(sql`
        ALTER TABLE users 
        ADD COLUMN IF NOT EXISTS passwordHash TEXT NULL
      `);
      console.log("[Migration] Added passwordHash column (or already exists)");
    } catch (error: any) {
      // MySQL doesn't support IF NOT EXISTS for columns, so we check differently
      if (error.code === 'ER_DUP_FIELDNAME') {
        console.log("[Migration] passwordHash column already exists");
      } else {
        // Try alternative approach for MySQL
        try {
          // Check if column exists
          const result = await db.execute(sql`
            SELECT COLUMN_NAME 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = DATABASE() 
            AND TABLE_NAME = 'users' 
            AND COLUMN_NAME = 'passwordHash'
          `);
          
          const rows = result[0] as any[];
          if (!rows || rows.length === 0) {
            await db.execute(sql`ALTER TABLE users ADD COLUMN passwordHash TEXT NULL`);
            console.log("[Migration] Added passwordHash column");
          } else {
            console.log("[Migration] passwordHash column already exists");
          }
        } catch (innerError) {
          console.warn("[Migration] Could not add passwordHash column:", innerError);
        }
      }
    }

    // Add loginMethod column if it doesn't exist
    try {
      const result = await db.execute(sql`
        SELECT COLUMN_NAME 
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_SCHEMA = DATABASE() 
        AND TABLE_NAME = 'users' 
        AND COLUMN_NAME = 'loginMethod'
      `);
      
      const rows = result[0] as any[];
      if (!rows || rows.length === 0) {
        await db.execute(sql`ALTER TABLE users ADD COLUMN loginMethod VARCHAR(64) DEFAULT 'local'`);
        console.log("[Migration] Added loginMethod column");
      } else {
        console.log("[Migration] loginMethod column already exists");
      }
    } catch (error) {
      console.warn("[Migration] Could not add loginMethod column:", error);
    }

    console.log("[Migration] Database migrations completed");
  } catch (error) {
    console.error("[Migration] Failed to run migrations:", error);
    // Don't throw - let the app continue even if migrations fail
  }
}
