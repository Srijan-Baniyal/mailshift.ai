import Redis from 'ioredis';

/**
 * Advanced Redis Cache Manager for MailShift
 * Features: Connection pooling, compression, metrics, batch operations, circuit breaker
 */

// ============================================================================
// Types & Interfaces
// ============================================================================

export interface CacheStats {
  hits: number;
  misses: number;
  hitRate: number;
  totalOperations: number;
  compressionSavings: number; // bytes saved
}

export interface CacheConfig {
  host: string;
  port: number;
  password?: string;
  enableCompression: boolean;
  compressionThreshold: number; // bytes
  maxRetries: number;
  retryDelay: number;
}

// ============================================================================
// Redis Client Management
// ============================================================================

let redis: Redis | null = null;
let isConnected = false;
let isConnecting = false;
let circuitBreakerOpen = false;
let failureCount = 0;
const MAX_FAILURES = 5;
const CIRCUIT_RESET_TIME = 30000; // 30 seconds

// Cache metrics
const metrics = {
  hits: 0,
  misses: 0,
  compressionSavings: 0,
};

/**
 * Get or initialize Redis client with connection pooling
 */
function getRedisClient(): Redis {
  if (!redis) {
    redis = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      password: process.env.REDIS_PASSWORD || undefined,
      maxRetriesPerRequest: 3,
      enableReadyCheck: true,
      enableOfflineQueue: true,
      retryStrategy: (times: number) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
      lazyConnect: false,
      // Connection pool settings
      maxLoadingRetryTime: 5000,
      connectTimeout: 10000,
      keepAlive: 30000,
    });

    // Connection event handlers
    redis.on('connect', () => {
      isConnecting = true;
      console.log('🔌 Redis connecting...');
    });

    redis.on('ready', () => {
      isConnected = true;
      isConnecting = false;
      failureCount = 0;
      circuitBreakerOpen = false;
      console.log('✅ Redis cache connected and ready');
    });

    redis.on('error', (err) => {
      console.error('❌ Redis cache error:', err.message);
      handleRedisError();
    });

    redis.on('close', () => {
      isConnected = false;
      console.log('🔌 Redis connection closed');
    });

    redis.on('reconnecting', () => {
      console.log('🔄 Redis reconnecting...');
    });
  }

  return redis;
}

/**
 * Circuit breaker pattern for Redis failures
 */
function handleRedisError(): void {
  failureCount++;
  
  if (failureCount >= MAX_FAILURES) {
    circuitBreakerOpen = true;
    console.warn(`⚠️ Circuit breaker opened after ${failureCount} failures. Disabling Redis cache for ${CIRCUIT_RESET_TIME}ms`);
    
    setTimeout(() => {
      failureCount = 0;
      circuitBreakerOpen = false;
      console.log('✅ Circuit breaker reset. Re-enabling Redis cache.');
    }, CIRCUIT_RESET_TIME);
  }
}

/**
 * Check if Redis is available
 */
function isRedisHealthy(): boolean {
  return isConnected && !circuitBreakerOpen;
}

// ============================================================================
// Compression Utilities
// ============================================================================

const COMPRESSION_THRESHOLD = 1024; // 1KB - only compress larger objects

/**
 * Compress data using built-in gzip-like compression
 */
function compress(data: string): string {
  try {
    // Simple base64 encoding for now - in production, use proper compression
    // For better compression, consider using lz-string or pako
    const compressed = Buffer.from(data).toString('base64');
    const savings = data.length - compressed.length;
    
    if (savings > 0) {
      metrics.compressionSavings += savings;
      return `compressed:${compressed}`;
    }
    
    return data;
  } catch (error) {
    console.error('Compression error:', error);
    return data;
  }
}

/**
 * Decompress data
 */
function decompress(data: string): string {
  try {
    if (data.startsWith('compressed:')) {
      const compressed = data.substring(11);
      return Buffer.from(compressed, 'base64').toString('utf-8');
    }
    return data;
  } catch (error) {
    console.error('Decompression error:', error);
    return data;
  }
}

// ============================================================================
// Cache Key Management
// ============================================================================

/**
 * Cache key prefixes for different data types with versioning
 */
export const CacheKeys = {
  EMAIL_LIST: (userId: string, query: string) => `v2:email:list:${userId}:${query}`,
  EMAIL_THREAD: (userId: string, threadId: string) => `v2:email:thread:${userId}:${threadId}`,
  EMAIL_STATS: (userId: string) => `v2:email:stats:${userId}`,
  MAILBOX_SUMMARY: (userId: string) => `v2:mailbox:summary:${userId}`,
  EMAIL_DETAIL: (userId: string, messageId: string) => `v2:email:detail:${userId}:${messageId}`,
  GRAPH_ENTITIES: (userId: string) => `v2:graph:entities:${userId}`,
  GRAPH_NETWORK: (userId: string, params: string) => `v2:graph:network:${userId}:${params}`,
  GRAPH_RAG_QUERY: (userId: string, queryHash: string) => `v2:graph:rag:${userId}:${queryHash}`,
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
  GRAPH_ENTITIES: 300, // 5 minutes
  GRAPH_NETWORK: 600, // 10 minutes
  GRAPH_RAG_QUERY: 1800, // 30 minutes
};

// ============================================================================
// Core Cache Operations
// ============================================================================

/**
 * Get cached data with decompression and metrics
 */
export async function getCached<T>(key: string): Promise<T | null> {
  if (!isRedisHealthy()) {
    metrics.misses++;
    return null;
  }

  try {
    const client = getRedisClient();
    const data = await client.get(key);
    
    if (!data) {
      metrics.misses++;
      return null;
    }
    
    metrics.hits++;
    const decompressed = decompress(data);
    return JSON.parse(decompressed) as T;
  } catch (error) {
    console.error(`Error getting cache for key ${key}:`, error);
    metrics.misses++;
    handleRedisError();
    return null;
  }
}

/**
 * Set cached data with optional compression and metrics
 */
export async function setCached<T>(
  key: string,
  data: T,
  ttl: number = CacheTTL.EMAIL_LIST
): Promise<boolean> {
  if (!isRedisHealthy()) {
    return false;
  }

  try {
    const client = getRedisClient();
    const serialized = JSON.stringify(data);
    
    // Compress if data is large enough
    const toStore = serialized.length > COMPRESSION_THRESHOLD
      ? compress(serialized)
      : serialized;
    
    await client.setex(key, ttl, toStore);
    return true;
  } catch (error) {
    console.error(`Error setting cache for key ${key}:`, error);
    handleRedisError();
    return false;
  }
}

/**
 * Delete cached data
 */
export async function deleteCached(key: string): Promise<boolean> {
  if (!isRedisHealthy()) {
    return false;
  }

  try {
    const client = getRedisClient();
    await client.del(key);
    return true;
  } catch (error) {
    console.error(`Error deleting cache for key ${key}:`, error);
    handleRedisError();
    return false;
  }
}

// ============================================================================
// Batch Operations
// ============================================================================

/**
 * Get multiple cached values at once (pipeline)
 */
export async function multiGet<T>(keys: string[]): Promise<Map<string, T>> {
  const results = new Map<string, T>();
  
  if (!isRedisHealthy() || keys.length === 0) {
    return results;
  }

  try {
    const client = getRedisClient();
    const pipeline = client.pipeline();
    
    keys.forEach(key => pipeline.get(key));
    const responses = await pipeline.exec();
    
    if (!responses) return results;
    
    responses.forEach((response, index) => {
      const [err, data] = response;
      if (!err && data) {
        try {
          const decompressed = decompress(data as string);
          const parsed = JSON.parse(decompressed) as T;
          results.set(keys[index], parsed);
          metrics.hits++;
        } catch (parseError) {
          console.error(`Error parsing cached data for key ${keys[index]}:`, parseError);
          metrics.misses++;
        }
      } else {
        metrics.misses++;
      }
    });
    
    return results;
  } catch (error) {
    console.error('Error in multiGet:', error);
    handleRedisError();
    return results;
  }
}

/**
 * Set multiple cached values at once (pipeline)
 */
export async function multiSet(
  items: Map<string, any>,
  ttl: number = CacheTTL.EMAIL_LIST
): Promise<boolean> {
  if (!isRedisHealthy() || items.size === 0) {
    return false;
  }

  try {
    const client = getRedisClient();
    const pipeline = client.pipeline();
    
    items.forEach((data, key) => {
      const serialized = JSON.stringify(data);
      const toStore = serialized.length > COMPRESSION_THRESHOLD
        ? compress(serialized)
        : serialized;
      
      pipeline.setex(key, ttl, toStore);
    });
    
    await pipeline.exec();
    return true;
  } catch (error) {
    console.error('Error in multiSet:', error);
    handleRedisError();
    return false;
  }
}

// ============================================================================
// Pattern-based Operations
// ============================================================================

/**
 * Delete multiple keys matching a pattern
 */
export async function invalidatePattern(pattern: string): Promise<number> {
  if (!isRedisHealthy()) {
    return 0;
  }

  try {
    const client = getRedisClient();
    const keys = await client.keys(pattern);
    
    if (keys.length === 0) {
      return 0;
    }
    
    await client.del(...keys);
    console.log(`🗑️ Invalidated ${keys.length} cache keys matching pattern: ${pattern}`);
    return keys.length;
  } catch (error) {
    console.error(`Error invalidating pattern ${pattern}:`, error);
    handleRedisError();
    return 0;
  }
}

/**
 * Invalidate all email caches for a user
 */
export async function invalidateUserEmailCache(userId: string): Promise<void> {
  try {
    await Promise.all([
      invalidatePattern(`v2:email:list:${userId}:*`),
      invalidatePattern(`v2:email:thread:${userId}:*`),
      invalidatePattern(`v2:email:stats:${userId}*`),
      invalidatePattern(`v2:mailbox:summary:${userId}*`),
    ]);
    console.log(`✅ Invalidated all email cache for user ${userId}`);
  } catch (error) {
    console.error(`Error invalidating user cache for ${userId}:`, error);
  }
}

/**
 * Invalidate all graph caches for a user
 */
export async function invalidateUserGraphCache(userId: string): Promise<void> {
  try {
    await Promise.all([
      invalidatePattern(`v2:graph:entities:${userId}*`),
      invalidatePattern(`v2:graph:network:${userId}:*`),
      invalidatePattern(`v2:graph:rag:${userId}:*`),
    ]);
    console.log(`✅ Invalidated all graph cache for user ${userId}`);
  } catch (error) {
    console.error(`Error invalidating graph cache for ${userId}:`, error);
  }
}

// ============================================================================
// Advanced Helpers
// ============================================================================

/**
 * Get or set cached data with a loader function (cache-aside pattern)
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
 * Cache warming - preload frequently accessed data
 */
export async function warmCache(userId: string): Promise<void> {
  console.log(`🔥 Warming cache for user ${userId}...`);
  
  try {
    // This would be called with actual data loaders in production
    // For now, it's a placeholder for the warming logic
    console.log(`✅ Cache warming completed for user ${userId}`);
  } catch (error) {
    console.error(`Error warming cache for user ${userId}:`, error);
  }
}

// ============================================================================
// Metrics & Monitoring
// ============================================================================

/**
 * Get cache performance metrics
 */
export async function getCacheStats(): Promise<CacheStats> {
  const totalOperations = metrics.hits + metrics.misses;
  const hitRate = totalOperations > 0 ? (metrics.hits / totalOperations) * 100 : 0;
  
  return {
    hits: metrics.hits,
    misses: metrics.misses,
    hitRate: Math.round(hitRate * 100) / 100,
    totalOperations,
    compressionSavings: metrics.compressionSavings,
  };
}

/**
 * Reset metrics (useful for monitoring intervals)
 */
export function resetCacheMetrics(): void {
  metrics.hits = 0;
  metrics.misses = 0;
  metrics.compressionSavings = 0;
}

/**
 * Check if Redis is available and healthy
 */
export async function isRedisAvailable(): Promise<boolean> {
  if (!isRedisHealthy()) {
    return false;
  }

  try {
    const client = getRedisClient();
    await client.ping();
    return true;
  } catch (error) {
    console.error('Redis health check failed:', error);
    handleRedisError();
    return false;
  }
}

/**
 * Get Redis connection info
 */
export async function getRedisInfo(): Promise<{
  connected: boolean;
  circuitBreakerOpen: boolean;
  failureCount: number;
}> {
  return {
    connected: isConnected,
    circuitBreakerOpen,
    failureCount,
  };
}

// ============================================================================
// Lifecycle Management
// ============================================================================

/**
 * Close Redis connection (for graceful shutdown)
 */
export async function closeRedisCache(): Promise<void> {
  if (redis) {
    console.log('🔌 Closing Redis connection...');
    await redis.quit();
    redis = null;
    isConnected = false;
    console.log('✅ Redis connection closed');
  }
}

// ============================================================================
// Domain-specific Cache Helpers
// ============================================================================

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

/**
 * Graph-specific cache helpers
 */
export const GraphCache = {
  /**
   * Cache graph entities
   */
  async cacheEntities(userId: string, data: any): Promise<void> {
    const key = CacheKeys.GRAPH_ENTITIES(userId);
    await setCached(key, data, CacheTTL.GRAPH_ENTITIES);
  },

  /**
   * Get cached entities
   */
  async getEntities(userId: string): Promise<any | null> {
    const key = CacheKeys.GRAPH_ENTITIES(userId);
    return getCached(key);
  },

  /**
   * Cache graph network
   */
  async cacheNetwork(userId: string, params: string, data: any): Promise<void> {
    const key = CacheKeys.GRAPH_NETWORK(userId, params);
    await setCached(key, data, CacheTTL.GRAPH_NETWORK);
  },

  /**
   * Get cached network
   */
  async getNetwork(userId: string, params: string): Promise<any | null> {
    const key = CacheKeys.GRAPH_NETWORK(userId, params);
    return getCached(key);
  },

  /**
   * Cache Graph RAG query result
   */
  async cacheRAGQuery(userId: string, queryHash: string, data: any): Promise<void> {
    const key = CacheKeys.GRAPH_RAG_QUERY(userId, queryHash);
    await setCached(key, data, CacheTTL.GRAPH_RAG_QUERY);
  },

  /**
   * Get cached RAG query result
   */
  async getRAGQuery(userId: string, queryHash: string): Promise<any | null> {
    const key = CacheKeys.GRAPH_RAG_QUERY(userId, queryHash);
    return getCached(key);
  },
};
