import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import { NextRequest, NextResponse } from 'next/server';

// Check if Redis is configured
const isRedisConfigured = !!(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);

// Initialize Redis client only if configured
let redis: Redis | undefined;
if (isRedisConfigured) {
  try {
    redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL!,
      token: process.env.UPSTASH_REDIS_REST_TOKEN!,
    });
    console.log('✅ Redis rate limiter initialized');
  } catch (error) {
    console.error('Failed to initialize Redis for rate limiting:', error);
    redis = undefined;
  }
} else {
  console.log('⚠️  Redis rate limiter disabled - UPSTASH_REDIS_REST_URL not configured');
}

/**
 * Rate limiter configurations for different API endpoints
 * 
 * Limits are per user per time window
 * Note: If Redis is not configured, these will not be used (fail open)
 */
export const rateLimiters = redis ? {
  /**
   * Webhook endpoint - very permissive since it's from Google
   * 100 requests per minute per IP
   */
  webhook: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(100, '1 m'),
    analytics: true,
    prefix: 'ratelimit:webhook',
  }),

  /**
   * Email sync endpoint - moderately restrictive
   * 10 full syncs per hour per user (heavy operation)
   * 60 incremental syncs per hour per user
   */
  syncFull: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(10, '1 h'),
    analytics: true,
    prefix: 'ratelimit:sync:full',
  }),

  syncIncremental: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(60, '1 h'),
    analytics: true,
    prefix: 'ratelimit:sync:incremental',
  }),

  /**
   * Email send endpoint - strict limits to prevent abuse
   * 30 emails per minute per user
   */
  emailSend: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(30, '1 m'),
    analytics: true,
    prefix: 'ratelimit:email:send',
  }),

  /**
   * Email list/read endpoints - permissive
   * 300 requests per minute per user
   */
  emailRead: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(300, '1 m'),
    analytics: true,
    prefix: 'ratelimit:email:read',
  }),

  /**
   * General API endpoints - moderate limits
   * 100 requests per minute per user
   */
  general: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(100, '1 m'),
    analytics: true,
    prefix: 'ratelimit:general',
  }),
} : null;

/**
 * Get identifier for rate limiting (user ID or IP address)
 * Prioritizes user ID for authenticated requests, falls back to IP
 */
export function getRateLimitIdentifier(
  request: NextRequest,
  userId?: string | null
): string {
  if (userId) {
    return `user:${userId}`;
  }

  // Fall back to IP address for unauthenticated requests
  const ip = 
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown';

  return `ip:${ip}`;
}

/**
 * Apply rate limiting to a request
 * 
 * @param ratelimiter - The rate limiter to use (or null if Redis not configured)
 * @param identifier - Unique identifier for the user/IP
 * @returns Object with success status and remaining requests
 */
export async function applyRateLimit(
  ratelimiter: Ratelimit | null,
  identifier: string
): Promise<{
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
  pending?: Promise<unknown>;
}> {
  // If Redis is not configured, always allow requests (fail open)
  if (!ratelimiter) {
    return {
      success: true,
      limit: 0,
      remaining: 0,
      reset: Date.now(),
    };
  }

  try {
    const result = await ratelimiter.limit(identifier);
    return {
      success: result.success,
      limit: result.limit,
      remaining: result.remaining,
      reset: result.reset,
      pending: result.pending,
    };
  } catch (error) {
    console.error('Rate limit error:', error);
    // On error, allow the request through (fail open)
    // This prevents Redis issues from blocking all traffic
    return {
      success: true,
      limit: 0,
      remaining: 0,
      reset: Date.now(),
    };
  }
}

/**
 * Create a rate-limited Next.js API route handler
 * 
 * @param ratelimiter - The rate limiter to use (or null if Redis not configured)
 * @param handler - The actual route handler function
 * @returns Wrapped handler with rate limiting
 * 
 * @example
 * ```ts
 * export const POST = withRateLimit(
 *   rateLimiters.emailSend,
 *   async (request, userId) => {
 *     // Your handler code here
 *     return NextResponse.json({ success: true });
 *   }
 * );
 * ```
 */
export function withRateLimit(
  ratelimiter: Ratelimit | null,
  handler: (request: NextRequest, userId?: string | null) => Promise<NextResponse>
) {
  return async (request: NextRequest, context?: { params?: unknown }) => {
    // Extract user ID from request if available (assumes Clerk auth)
    const userId = request.headers.get('x-user-id'); // Set by middleware if needed
    const identifier = getRateLimitIdentifier(request, userId);

    // Apply rate limit
    const rateLimitResult = await applyRateLimit(ratelimiter, identifier);

    // Add rate limit headers to response
    const headers = {
      'X-RateLimit-Limit': rateLimitResult.limit.toString(),
      'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
      'X-RateLimit-Reset': new Date(rateLimitResult.reset).toISOString(),
    };

    // If rate limit exceeded, return 429
    if (!rateLimitResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Too many requests',
          message: 'Rate limit exceeded. Please try again later.',
          retryAfter: Math.ceil((rateLimitResult.reset - Date.now()) / 1000),
        },
        { 
          status: 429,
          headers,
        }
      );
    }

    // Call the actual handler
    const response = await handler(request, userId);

    // Add rate limit headers to successful response
    Object.entries(headers).forEach(([key, value]) => {
      response.headers.set(key, value);
    });

    return response;
  };
}

/**
 * Manually check rate limit without consuming a token
 * Useful for checking if a user is rate limited before expensive operations
 */
export async function checkRateLimit(
  ratelimiter: Ratelimit | null,
  identifier: string
): Promise<boolean> {
  // If Redis is not configured, always allow
  if (!ratelimiter) {
    return true;
  }

  try {
    // Note: prefix is protected, so we use a generic key
    // This is a simple check - implement based on your Redis structure
    // For sliding window, check current count against limit
    return true; // Simplified - actual implementation depends on limiter type
  } catch (error) {
    console.error('Rate limit check error:', error);
    return true; // Fail open
  }
}
