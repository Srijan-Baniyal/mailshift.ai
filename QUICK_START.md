# MailShift Quick Start

## The Problem You're Having

**Graph is empty** because entity extraction hasn't run yet! Here's why:

1. ✅ You have emails synced
2. ❌ Worker is not running to extract entities
3. ❌ No entities = empty graph

## Fix It Now (3 Steps)

### Step 1: Check Current Status
```bash
bash scripts/debug-status.sh
```

This shows you:
- How many entities exist (probably 0)
- How many emails are synced
- Queue status

### Step 2: Start the Worker
**Open a new terminal** and run:
```bash
pnpm worker
```

Keep this running! It processes:
- Entity extraction jobs
- Embedding generation
- Background syncs

### Step 3: Trigger Entity Extraction

**Option A: Trigger new sync** (extracts entities for ALL emails)
```bash
curl -X POST http://localhost:3000/api/sync -H "Content-Type: application/json" -d '{"syncType":"full","maxThreads":100}'
```

**Option B: Wait for incremental** (next time you get emails)
Just wait - new emails will auto-extract entities

## Watch It Work

In the worker terminal, you'll see:
```
Processing incremental sync for user user_abc123
Extracting entities for message 42
Extracted 5 entities for message 42
Generated embedding for message 42
```

Then refresh your graph visualization and you'll see nodes!

## How Long Does It Take?

- **Per email**: ~2-5 seconds
  - Entity extraction: ~1-2s (OpenAI API call)
  - Neo4j storage: ~0.5s
  - Embedding generation: ~1s (OpenAI API call)
  
- **For 100 emails**: ~5-10 minutes
- **For 1000 emails**: ~1-2 hours

## Check Progress

```bash
# See how many entities extracted so far
curl http://localhost:3000/api/knowledge-graph/status

# See queue progress
curl http://localhost:3000/api/queue/stats
```

## Common Issues

### "No entities found"
- Worker not running → `pnpm worker`
- Feature flag disabled → Check `.env` has `ENABLE_ENTITY_EXTRACTION=true`

### "Worker errors"
- OpenAI API key invalid → Check `OPENAI_API_KEY` in `.env`
- Redis not running → `brew services start redis`

### "Sync fails"
- Gmail OAuth expired → Sign out and sign in again
- Rate limit hit → Wait a few minutes

## Full System Architecture

```
User Clicks "Sync" 
    ↓
API queues sync job → Bull MQ (Redis)
    ↓
Worker picks up job
    ↓
EmailSyncEngine fetches from Gmail
    ↓
Saves to PostgreSQL
    ↓
Queues entity extraction job for each email
    ↓
Worker picks up extraction job
    ↓
OpenAI extracts entities
    ↓
Neo4j stores graph
    ↓
OpenAI generates embedding
    ↓
PostgreSQL stores vector
    ↓
DONE! Graph now has data
```

## That's It!

Just run `pnpm worker` and wait for it to process your emails. The graph will populate automatically.
