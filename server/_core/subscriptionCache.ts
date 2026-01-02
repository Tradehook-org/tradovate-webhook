/**
 * In-memory cache for subscription status
 * Reduces database load for frequent subscription checks
 * TTL: 5 minutes for active subscriptions, 1 minute for inactive
 */

interface CacheEntry {
  status: string;
  isActive: boolean;
  expiresAt: number;
}

class SubscriptionCache {
  private cache: Map<number, CacheEntry> = new Map();
  private readonly ACTIVE_TTL = 5 * 60 * 1000; // 5 minutes for active subscriptions
  private readonly INACTIVE_TTL = 60 * 1000; // 1 minute for inactive (they might subscribe)
  
  /**
   * Get cached subscription status
   */
  get(userId: number): CacheEntry | null {
    const entry = this.cache.get(userId);
    if (!entry) return null;
    
    // Check if expired
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(userId);
      return null;
    }
    
    return entry;
  }
  
  /**
   * Set subscription status in cache
   */
  set(userId: number, status: string, isActive: boolean): void {
    const ttl = isActive ? this.ACTIVE_TTL : this.INACTIVE_TTL;
    this.cache.set(userId, {
      status,
      isActive,
      expiresAt: Date.now() + ttl,
    });
  }
  
  /**
   * Invalidate cache for a user (call after subscription changes)
   */
  invalidate(userId: number): void {
    this.cache.delete(userId);
  }
  
  /**
   * Invalidate cache by Stripe customer ID
   */
  invalidateByCustomerId(stripeCustomerId: string, userIdLookup: Map<string, number>): void {
    const userId = userIdLookup.get(stripeCustomerId);
    if (userId) {
      this.cache.delete(userId);
    }
  }
  
  /**
   * Clear all cache entries
   */
  clear(): void {
    this.cache.clear();
  }
  
  /**
   * Get cache statistics
   */
  stats(): { size: number; entries: Array<{ userId: number; expiresIn: number }> } {
    const now = Date.now();
    const entries = Array.from(this.cache.entries()).map(([userId, entry]) => ({
      userId,
      expiresIn: Math.max(0, entry.expiresAt - now),
    }));
    return { size: this.cache.size, entries };
  }
}

// Singleton instance
export const subscriptionCache = new SubscriptionCache();

// Customer ID to User ID mapping for webhook invalidation
export const customerToUserMap = new Map<string, number>();

/**
 * Register customer mapping for cache invalidation
 */
export function registerCustomerMapping(stripeCustomerId: string, userId: number): void {
  customerToUserMap.set(stripeCustomerId, userId);
}

/**
 * Check if user has active subscription (with caching)
 */
export async function isSubscriptionActive(
  userId: number,
  dbLookup: () => Promise<{ status: string } | null>
): Promise<boolean> {
  // Check cache first
  const cached = subscriptionCache.get(userId);
  if (cached !== null) {
    return cached.isActive;
  }
  
  // Cache miss - fetch from database
  const subscription = await dbLookup();
  const status = subscription?.status || 'inactive';
  const isActive = status === 'active' || status === 'trialing';
  
  // Store in cache
  subscriptionCache.set(userId, status, isActive);
  
  return isActive;
}
