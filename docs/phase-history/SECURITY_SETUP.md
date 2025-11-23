# 🔐 Security Setup Guide

This guide covers the security features implemented in mailshift, including webhook signature verification and rate limiting.

## Overview

### Security Features

1. **Webhook Signature Verification** - Validates that webhook requests are from Google Pub/Sub
2. **Rate Limiting** - Prevents API abuse and protects against DoS attacks
3. **Timestamp Verification** - Prevents replay attacks on webhooks
4. **User Isolation** - Rate limits per user/IP to prevent one user from affecting others

## 🔧 Setup Instructions

### 1. Generate Webhook Secret

Generate a secure random secret for webhook verification:

```bash
openssl rand -base64 32
```

Add this to your `.env.local`:

```env
WEBHOOK_SECRET=your_generated_secret_here
```

### 2. Configure Pub/Sub Subscription

When creating your Google Cloud Pub/Sub push subscription, configure it to send the webhook secret:

#### Using Google Cloud Console

1. Go to [Pub/Sub Subscriptions](https://console.cloud.google.com/cloudpubsub/subscription)
2. Select your `gmail-notifications-sub` subscription
3. Click "Edit"
4. Under "Endpoint URL", add your webhook URL
5. Enable "Authentication" and select "Custom token"
6. Add the same webhook secret you generated above

#### Using gcloud CLI

```bash
gcloud pubsub subscriptions create gmail-notifications-sub \
  --topic=gmail-notifications \
  --push-endpoint=https://your-domain.com/api/gmail-webhook \
  --push-auth-service-account=YOUR_SERVICE_ACCOUNT_EMAIL
```

### 3. Configure Redis for Rate Limiting

Rate limiting uses Redis for distributed state management.

#### Option A: Local Redis (Development)

```bash
# Install Redis
brew install redis

# Start Redis
brew services start redis

# Verify it's running
redis-cli ping  # Should return "PONG"
```

Your `.env.local`:

```env
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
```

#### Option B: Upstash Redis (Production Recommended)

1. Create a free account at [Upstash](https://upstash.com/)
2. Create a new Redis database
3. Copy the REST URL and token

Your `.env.local`:

```env
UPSTASH_REDIS_REST_URL=https://your-redis.upstash.io
UPSTASH_REDIS_REST_TOKEN=your_token_here
```

**Note**: If `UPSTASH_REDIS_REST_URL` is set, the app will use Upstash Redis. Otherwise, it falls back to local Redis.

### 4. Test Security Features

#### Test Webhook Verification

```bash
# This should fail with 401 (invalid signature)
curl -X POST https://your-domain.com/api/gmail-webhook \
  -H "Content-Type: application/json" \
  -H "x-goog-signature: invalid" \
  -H "x-goog-timestamp: $(date +%s)" \
  -d '{"message":{"data":"dGVzdA=="}}'

# Expected response:
# {"error":"Webhook verification failed","reason":"Invalid signature..."}
```

#### Test Rate Limiting

```bash
# Send multiple requests rapidly
for i in {1..35}; do
  curl -X POST https://your-domain.com/api/emails/send \
    -H "Authorization: Bearer YOUR_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"to":"test@example.com","subject":"Test","body":"Test"}' &
done

# After 30 requests in a minute, you should see:
# {"success":false,"error":"Too many requests","message":"Too many emails sent..."}
```

## 📊 Rate Limit Configuration

### Current Limits

| Endpoint | Limit | Window | Description |
|----------|-------|--------|-------------|
| Webhook | 100 req/min | 1 minute | Per IP address |
| Full Sync | 10 req/hour | 1 hour | Per user (heavy operation) |
| Incremental Sync | 60 req/hour | 1 hour | Per user |
| Email Send | 30 req/min | 1 minute | Per user (spam prevention) |
| Email Read | 300 req/min | 1 minute | Per user |
| General API | 100 req/min | 1 minute | Per user |

### Customizing Rate Limits

Edit `lib/security/rate-limit.ts` to adjust limits:

```typescript
export const rateLimiters = {
  emailSend: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(50, '1 m'), // Change to 50 req/min
    analytics: true,
    prefix: 'ratelimit:email:send',
  }),
  // ... other limiters
};
```

### Understanding Rate Limit Headers

All API responses include rate limit information:

```
X-RateLimit-Limit: 30           # Maximum requests allowed
X-RateLimit-Remaining: 25        # Requests remaining in window
X-RateLimit-Reset: 2024-11-17... # When the limit resets
```

When rate limited (429 response):

```json
{
  "success": false,
  "error": "Too many requests",
  "message": "Rate limit exceeded. Please try again later.",
  "retryAfter": 45  // Seconds until retry
}
```

## 🔍 Monitoring & Debugging

### Check Rate Limit Status

```bash
# Connect to Redis
redis-cli

# View all rate limit keys
KEYS ratelimit:*

# Check specific user's rate limit
GET ratelimit:email:send:user:user_xxxxx

# View rate limit analytics (if Upstash)
# Available in Upstash dashboard at https://console.upstash.com/
```

### Webhook Verification Logs

Check application logs for webhook verification:

```bash
# Successful verification
# No specific log (silent success)

# Failed verification
[Error] Webhook verification failed: Invalid signature - request not from Google Pub/Sub

# Timestamp issues
[Error] Webhook verification failed: Invalid or expired timestamp - possible replay attack
```

### Rate Limit Logs

```bash
# Rate limit exceeded
[Warn] Rate limit exceeded for webhook from ip:xxx.xxx.xxx.xxx

# Rate limit errors (Redis issues)
[Error] Rate limit error: <error details>
# Note: App fails open (allows request) on Redis errors
```

## 🚨 Security Best Practices

### Production Checklist

- [ ] Set `WEBHOOK_SECRET` to a strong random value (32+ bytes)
- [ ] Use Upstash Redis or managed Redis for rate limiting
- [ ] Enable HTTPS for webhook endpoint
- [ ] Configure Google Cloud service account with minimal permissions
- [ ] Monitor rate limit analytics regularly
- [ ] Set up alerts for unusual traffic patterns
- [ ] Review and adjust rate limits based on usage patterns

### Development Mode

For local development, webhook verification has a fallback:

- If `WEBHOOK_SECRET` is not set, verification is skipped with a warning
- This allows testing without full Pub/Sub setup
- **Never deploy to production without `WEBHOOK_SECRET` configured**

### IP Address Detection

Rate limiting uses the following order to determine IP:

1. `x-forwarded-for` header (behind proxy/load balancer)
2. `x-real-ip` header (alternative proxy header)
3. `request.ip` (direct connection)
4. `unknown` (fallback)

For production behind a proxy, ensure your proxy sets these headers correctly.

## 🔐 Advanced Configuration

### Custom Rate Limiters

Create custom rate limiters for specific endpoints:

```typescript
import { Ratelimit } from '@upstash/ratelimit';
import { redis } from '@/lib/security/rate-limit';

export const customLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(100, '5 m'),
  analytics: true,
  prefix: 'ratelimit:custom',
});
```

### Using the `withRateLimit` Wrapper

Simplify rate limiting in new routes:

```typescript
import { withRateLimit, rateLimiters } from '@/lib/security/rate-limit';

export const POST = withRateLimit(
  rateLimiters.general,
  async (request, userId) => {
    // Your handler code - rate limiting already applied
    return NextResponse.json({ success: true });
  }
);
```

### Webhook Verification in Other Routes

Reuse webhook verification for custom endpoints:

```typescript
import { verifyWebhook } from '@/lib/security/webhook-verification';

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get('x-goog-signature');
  const timestamp = request.headers.get('x-goog-timestamp');
  const secret = process.env.WEBHOOK_SECRET || '';
  
  const verification = verifyWebhook(body, signature, timestamp, secret);
  
  if (!verification.valid) {
    return NextResponse.json(
      { error: verification.reason },
      { status: 401 }
    );
  }
  
  // Process verified request
}
```

## 📚 Additional Resources

### Rate Limiting
- [Upstash Rate Limit Docs](https://upstash.com/docs/redis/sdks/ratelimit-ts/overview)
- [Rate Limiting Strategies](https://cloud.google.com/architecture/rate-limiting-strategies-techniques)

### Webhook Security
- [Google Pub/Sub Authentication](https://cloud.google.com/pubsub/docs/push#authentication_and_authorization)
- [HMAC-SHA256 Signature Verification](https://en.wikipedia.org/wiki/HMAC)
- [Preventing Replay Attacks](https://cheatsheetseries.owasp.org/cheatsheets/Web_Service_Security_Cheat_Sheet.html)

### Redis
- [Redis Documentation](https://redis.io/docs/)
- [Upstash Redis](https://upstash.com/docs/redis)

## 🐛 Troubleshooting

### Webhook Verification Always Fails

1. **Check secret configuration**
   ```bash
   # Verify secret is set
   echo $WEBHOOK_SECRET
   ```

2. **Verify Pub/Sub subscription configuration**
   ```bash
   gcloud pubsub subscriptions describe gmail-notifications-sub
   ```

3. **Check for clock skew**
   - Timestamp verification allows 5-minute window
   - Ensure server time is synchronized with NTP

### Rate Limiting Not Working

1. **Check Redis connection**
   ```bash
   redis-cli ping
   # or
   curl https://your-redis.upstash.io/ping
   ```

2. **Verify environment variables**
   ```bash
   echo $UPSTASH_REDIS_REST_URL
   echo $UPSTASH_REDIS_REST_TOKEN
   ```

3. **Check Redis keys**
   ```bash
   redis-cli KEYS "ratelimit:*"
   ```

### Rate Limits Too Strict/Lenient

Adjust limits in `lib/security/rate-limit.ts` based on your needs:

- Higher traffic app? Increase limits
- Preventing abuse? Decrease limits
- Different user tiers? Create tier-specific limiters

---

**Last Updated**: November 17, 2024  
**Related Docs**: [README.md](../README.md) | [README.PROGRESS.md](../README.PROGRESS.md)
