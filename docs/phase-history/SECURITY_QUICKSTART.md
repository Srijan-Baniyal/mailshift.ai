# 🔐 Security Quick Start

**TL;DR**: 2-minute setup for webhook verification and rate limiting.

## Step 1: Install Dependencies ✅
```bash
pnpm add @upstash/ratelimit @upstash/redis
```
_Already done!_

## Step 2: Environment Variables

Add to `.env.local`:

```env
# Generate with: openssl rand -base64 32
WEBHOOK_SECRET=your_secret_here

# Option A: Upstash Redis (production)
UPSTASH_REDIS_REST_URL=https://your-redis.upstash.io
UPSTASH_REDIS_REST_TOKEN=your_token

# Option B: Local Redis (dev)
REDIS_HOST=localhost
REDIS_PORT=6379
```

## Step 3: Generate Secret

```bash
openssl rand -base64 32
```

Copy output to `WEBHOOK_SECRET` in `.env.local`

## Step 4: Start Redis (Local Dev)

```bash
# macOS
brew install redis && brew services start redis

# Or Docker
docker run -d -p 6379:6379 redis:alpine

# Verify
redis-cli ping  # Should return "PONG"
```

## Step 5: Test

```bash
# Start dev server
pnpm dev

# Test webhook (should fail with 401)
curl -X POST http://localhost:3000/api/gmail-webhook \
  -H "x-goog-signature: invalid" \
  -H "x-goog-timestamp: $(date +%s)" \
  -d '{"test":"data"}'
```

## What You Get

### ✅ Webhook Protection
- HMAC-SHA256 signature verification
- Replay attack prevention (5-min window)
- Only accepts requests from Google Pub/Sub

### ✅ Rate Limiting
| Endpoint | Limit |
|----------|-------|
| Email Send | 30/min |
| Full Sync | 10/hour |
| Incremental Sync | 60/hour |
| Email Read | 300/min |
| Webhook | 100/min |

### ✅ Response Headers
```
X-RateLimit-Limit: 30
X-RateLimit-Remaining: 25
X-RateLimit-Reset: 2024-11-17T...
```

## Production Setup

1. **Create Upstash account**: https://upstash.com
2. **Create Redis database** (free tier available)
3. **Copy REST URL + Token** to `.env.local`
4. **Generate webhook secret**: `openssl rand -base64 32`
5. **Update Google Pub/Sub subscription** with webhook secret

## Files Created

```
lib/security/
  ├── webhook-verification.ts  # Signature verification
  └── rate-limit.ts           # Rate limiting

docs/
  ├── SECURITY_SETUP.md                    # Full guide
  ├── SECURITY_IMPLEMENTATION_SUMMARY.md   # What was built
  └── SECURITY_QUICKSTART.md               # This file
```

## Protected Routes

- ✅ `POST /api/gmail-webhook` - Webhook + rate limit
- ✅ `POST /api/sync` - Rate limited (10/hour full, 60/hour incremental)
- ✅ `POST /api/emails/send` - Rate limited (30/min)
- ✅ `GET /api/mails/list` - Rate limited (300/min)

## Common Issues

### "Rate limiting not working"
```bash
# Check Redis
redis-cli ping

# or Upstash
curl https://your-redis.upstash.io/ping
```

### "Webhook always fails"
```bash
# Check secret is set
echo $WEBHOOK_SECRET

# In dev, it's optional (warns but allows through)
```

## Learn More

📖 [Full Setup Guide](./SECURITY_SETUP.md) - Detailed configuration  
📖 [Implementation Summary](./SECURITY_IMPLEMENTATION_SUMMARY.md) - What was built

---

**Ready to go!** Your API is now protected against abuse and unauthorized webhooks.
