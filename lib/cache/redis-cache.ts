import Redis from 'ioredis';

/**
 * Centralized Redis cache manager for email data
 * Provides fast caching for mailbox lists, email threads, and stats
 * with automatic TTL and invalidation support
 */

// Initialize Redis client
let redis: Redis | null = null;

function getRedisClient(): Redis {
  if (!redis) {
    redis = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      password: process.env.REDIS_PASSWORD || undefined,
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
      retryStrategy: (times: number) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
      lazyConnect: true,
    });

    // Handle Redis connection errors gracefully
    redis.on('error', (err) => {
      console.error('Redis cache error:', err);
    });

    redis.on('connect', () => {
      console.log('Redis cache connected');
    });
  }

  return redis;
}

/**
 * Cache key prefixes for different data types
 */
export const CacheKeys = {
  EMAIL_LIST: (userId: string, query: string) => `email:list:${userId}:${query}`,
  EMAIL_THREAD: (userId: string, threadId: string) => `email:thread:${userId}:${threadId}`,
  EMAIL_STATS: (userId: string) => `email:stats:${userId}`,
  MAILBOX_SUMMARY: (userId: string) => `mailbox:summary:${userId}`,
  EMAIL_DETAIL: (userId: string, messageId: string) => `email:detail:${userId}:${messageId}`,
};

/**
 * Default TTL values (in seconds)
 */
export const CacheTTL = {
  EMAIL_LIST: 60, // 1 minute
  EMAIL_THREAD: 300, // 5 minutes
  EMAIL_STATS: 180, // 3 minutes
  MAILBOX_SUMMARY: 60, // 1 minute
  EMAIL_DETAIL: 600, // 10 minutes
};

/**
 * Get cached data
 */
export async function getCached<T>(key: string): Promise<T | null> {
  try {
    const client = getRedisClient();
    await client.connect().catch(() => {}); // Ensure connected
    
    const data = await client.get(key);
    if (!data) {
      return null;
    }
    
    return JSON.parse(data) as T;
  } catch (error) {
    console.error(`Error getting cache for key ${key}:`, error);
    return null;
  }
}

/**
 * Set cached data with TTL
 */
export async function setCached<T>(
  key: string,
  data: T,
  ttl: number = CacheTTL.EMAIL_LIST
): Promise<boolean> {
  try {
    const client = getRedisClient();
    await client.connect().catch(() => {}); // Ensure connected
    
    await client.setex(key, ttl, JSON.stringify(data));
    return true;
  } catch (error) {
    console.error(`Error setting cache for key ${key}:`, error);
    return false;
  }
}

/**
 * Delete cached data
 */
export async function deleteCached(key: string): Promise<boolean> {
  try {
    const client = getRedisClient();
    await client.connect().catch(() => {}); // Ensure connected
    
    await client.del(key);
    return true;
  } catch (error) {
    console.error(`Error deleting cache for key ${key}:`, error);
    return false;
  }
}

/**
 * Delete multiple keys matching a pattern
 */
export async function invalidatePattern(pattern: string): Promise<number> {
  try {
    const client = getRedisClient();
    await client.connect().catch(() => {}); // Ensure connected
    
    const keys = await client.keys(pattern);
    if (keys.length === 0) {
      return 0;
    }
    
    await client.del(...keys);
    return keys.length;
  } catch (error) {
    console.error(`Error invalidating pattern ${pattern}:`, error);
    return 0;
  }
}

/**
 * Invalidate all email caches for a user
 */
export async function invalidateUserEmailCache(userId: string): Promise<void> {
  try {
    await Promise.all([
      invalidatePattern(`email:list:${userId}:*`),
      invalidatePattern(`email:thread:${userId}:*`),
      invalidatePattern(`email:stats:${userId}*`),
      invalidatePattern(`mailbox:summary:${userId}*`),
    ]);
    console.log(`Invalidated all email cache for user ${userId}`);
  } catch (error) {
    console.error(`Error invalidating user cache for ${userId}:`, error);
  }
}

/**
 * Get or set cached data with a loader function
 */
export async function getOrSet<T>(
  key: string,
  loader: () => Promise<T>,
  ttl: number = CacheTTL.EMAIL_LIST
): Promise<T> {
  // Try to get from cache first
  const cached = await getCached<T>(key);
  if (cached !== null) {
    return cached;
  }

  // Load from source
  const data = await loader();

  // Cache the result (don't await to avoid blocking)
  setCached(key, data, ttl).catch((err) => {
    console.error('Failed to cache data:', err);
  });

  return data;
}

/**
 * Check if Redis is available
 */
export async function isRedisAvailable(): Promise<boolean> {
  try {
    const client = getRedisClient();
    await client.connect().catch(() => {});
    await client.ping();
    return true;
  } catch (error) {
    console.error('Redis unavailable:', error);
    return false;
  }
}

/**
 * Close Redis connection (for graceful shutdown)
 */
export async function closeRedisCache(): Promise<void> {
  if (redis) {
    await redis.quit();
    redis = null;
  }
}

/**
 * Email-specific cache helpers
 */
export const EmailCache = {
  /**
   * Cache email list for a user with specific query
   */
  async cacheEmailList(userId: string, query: string, data: any): Promise<void> {
    const key = CacheKeys.EMAIL_LIST(userId, query);
    await setCached(key, data, CacheTTL.EMAIL_LIST);
  },

  /**
   * Get cached email list
   */
  async getEmailList(userId: string, query: string): Promise<any | null> {
    const key = CacheKeys.EMAIL_LIST(userId, query);
    return getCached(key);
  },

  /**
   * Cache email thread
   */
  async cacheThread(userId: string, threadId: string, data: any): Promise<void> {
    const key = CacheKeys.EMAIL_THREAD(userId, threadId);
    await setCached(key, data, CacheTTL.EMAIL_THREAD);
  },

  /**
   * Get cached thread
   */
  async getThread(userId: string, threadId: string): Promise<any | null> {
    const key = CacheKeys.EMAIL_THREAD(userId, threadId);
    return getCached(key);
  },

  /**
   * Cache email stats
   */
  async cacheStats(userId: string, data: any): Promise<void> {
    const key = CacheKeys.EMAIL_STATS(userId);
    await setCached(key, data, CacheTTL.EMAIL_STATS);
  },

  /**
   * Get cached stats
   */
  async getStats(userId: string): Promise<any | null> {
    const key = CacheKeys.EMAIL_STATS(userId);
    return getCached(key);
  },

  /**
   * Cache mailbox summary
   */
  async cacheMailboxSummary(userId: string, data: any): Promise<void> {
    const key = CacheKeys.MAILBOX_SUMMARY(userId);
    await setCached(key, data, CacheTTL.MAILBOX_SUMMARY);
  },

  /**
   * Get cached mailbox summary
   */
  async getMailboxSummary(userId: string): Promise<any | null> {
    const key = CacheKeys.MAILBOX_SUMMARY(userId);
    return getCached(key);
  },
};
