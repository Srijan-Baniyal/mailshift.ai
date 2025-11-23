# Debug: Why is my Knowledge Graph Empty? 😭

## Quick Diagnosis

Run these commands to see what's wrong:

```bash
# 1. Check if emails exist
curl -s http://localhost:3000/api/sync/status | jq '.data'

# 2. Check if Neo4j is working
curl -s http://localhost:3000/api/knowledge-graph/status | jq '.data'

# 3. Check queue status
curl -s http://localhost:3000/api/queue/stats | jq '.'
```

## Common Problems & Solutions

### Problem 1: Worker Not Running ❌
**Symptoms:**
- Graph shows 0 entities
- `entityExtractionQueue.active = 0`
- No logs in worker terminal

**Solution:**
```bash
# Terminal 1: Start worker
pnpm worker

# You should see:
# 🚀 Worker started - processing jobs from Bull MQ queues
# 📧 Email sync queue: active
# 🧠 Entity extraction queue: active
```

### Problem 2: No Jobs Queued ❌
**Symptoms:**
- Worker running but doing nothing
- All queue counts are 0

**Solution:**
```bash
# Manually test extraction
pnpm test-extraction

# This will:
# 1. Find an email in your DB
# 2. Queue it for entity extraction
# 3. Worker will pick it up automatically
```

### Problem 3: Redis Not Connected ❌
**Symptoms:**
- Worker fails to start
- Error: "ECONNREFUSED"

**Solution:**
```bash
# Check Redis
redis-cli ping
# Should return: PONG

# If not, start it:
brew services start redis
```

### Problem 4: OpenAI API Key Invalid ❌
**Symptoms:**
- Worker logs show "401 Unauthorized" or "Invalid API key"
- Jobs fail repeatedly

**Solution:**
```bash
# Check your .env file
grep OPENAI_API_KEY .env

# Should show: OPENAI_API_KEY=sk-...
# If missing or invalid, add correct key
```

### Problem 5: Neo4j Not Connected ❌
**Symptoms:**
- Error: "Failed to connect to Neo4j"
- status API shows `connected: false`

**Solution:**
```bash
# Check Neo4j credentials in .env
grep NEO4J .env

# Should show:
# NEO4J_URI=neo4j+s://...
# NEO4J_USERNAME=neo4j
# NEO4J_PASSWORD=...

# Test connection manually
curl http://localhost:3000/api/knowledge-graph/health
```

### Problem 6: Database/Table Issues ❌
**Symptoms:**
- Error: "relation does not exist"
- Error: "column not found"

**Solution:**
```bash
# Push latest schema
pnpm db:push

# Run pgvector migration (in Supabase SQL editor):
CREATE EXTENSION IF NOT EXISTS vector;
ALTER TABLE email_messages ADD COLUMN IF NOT EXISTS embedding vector(1536);
```

## Step-by-Step Fix Process

### Step 1: Start Fresh

```bash
# Terminal 1: Redis
brew services start redis

# Terminal 2: Worker  
pnpm worker

# Terminal 3: App
pnpm dev
```

### Step 2: Test Entity Extraction

```bash
# Terminal 4: Test extraction
pnpm test-extraction
```

Watch Terminal 2 (worker). You should see:
```
Extracting entities for message 123
Extracted 5 entities for message 123
Generated embedding for message 123
```

### Step 3: Check Results

```bash
# Check if entities were created
curl -s http://localhost:3000/api/knowledge-graph/status | jq '.data.neo4j.entityCount'

# Should be > 0
```

### Step 4: Trigger Bulk Processing

If test worked, process all emails:

1. Open browser: `http://localhost:3000/dashboard`
2. Sign in
3. Wait 2 seconds
4. Check browser console: Should see "✅ Queued X emails for entity extraction"
5. Watch worker terminal process them all

## Manual Job Queue (Last Resort)

If auto-queue isn't working, manually queue jobs:

```bash
# Create a script: queue-all.ts
import { db } from './database/client';
import { emailMessages, emailAccounts } from './database/schema';
import { eq } from 'drizzle-orm';
import { addEntityExtractionJob } from './lib/queue/email-sync-queue';

async function queueAll() {
  const accounts = await db.select().from(emailAccounts).limit(1);
  const account = accounts[0];
  
  const messages = await db
    .select({ id: emailMessages.id })
    .from(emailMessages)
    .where(eq(emailMessages.accountId, account.id))
    .limit(100);
  
  for (const msg of messages) {
    await addEntityExtractionJob({
      messageId: msg.id,
      accountId: account.id,
      userId: account.clerkUserId,
    });
  }
  
  console.log(`Queued ${messages.length} jobs`);
}

queueAll();
```

Run it:
```bash
npx tsx queue-all.ts
```

## Expected Timeline

After fixing and queuing jobs:

- **First 10 emails**: ~30-60 seconds
- **100 emails**: ~5-10 minutes  
- **1000 emails**: ~1-2 hours

Each email takes ~3-5 seconds:
- Entity extraction: ~1-2s (OpenAI API)
- Neo4j storage: ~0.5s
- Embedding generation: ~1s (OpenAI API)
- Total: ~3-5s per email

## Success Indicators

You'll know it's working when:

1. **Worker logs show activity:**
   ```
   Processing full sync for user_123
   Extracting entities for message 456
   Extracted 5 entities for message 456
   Generated embedding for message 456
   ```

2. **Status API shows growth:**
   ```bash
   curl http://localhost:3000/api/knowledge-graph/status
   # entityCount increases over time
   ```

3. **Graph visualization shows nodes**
   - Open dashboard
   - Go to AI Mode tab
   - See nodes and edges appear

4. **Chat works:**
   - Ask: "Who have I been emailing about?"
   - Get real answers with sources

## Still Not Working?

Check these files exist and have no syntax errors:

```bash
# Core files
ls -la lib/queue/email-sync-queue.ts
ls -la lib/knowledge-graph/entity-extractor.ts
ls -la lib/knowledge-graph/neo4j-graph-service.ts
ls -la lib/graph-rag/embedding-service.ts

# Check for TypeScript errors
npx tsc --noEmit
```

Run the full check:
```bash
bash scripts/check-services.sh
```

## Get Live Status

While worker is running, watch progress:

```bash
# Watch entities grow
watch -n 5 'curl -s http://localhost:3000/api/knowledge-graph/status | jq ".data.neo4j.entityCount"'

# Watch queue
watch -n 2 'curl -s http://localhost:3000/api/queue/stats | jq ".entityExtraction"'
```

## The Nuclear Option 🔥

If absolutely nothing works, try resetting:

```bash
# 1. Stop everything
pkill -f "pnpm worker"
pkill -f "pnpm dev"

# 2. Clear Redis
redis-cli FLUSHALL

# 3. Clear Neo4j (CAUTION: deletes all graph data!)
# In Neo4j browser or Cypher shell:
# MATCH (n) DETACH DELETE n

# 4. Restart from Step 1 above
```

This should work! If it still doesn't, share the exact error messages from the worker terminal. 🚀
