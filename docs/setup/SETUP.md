# MailShift Complete Setup Guide

## What's Working Now ✅

Your MailShift system is now fully configured with:

1. **Auto Account Creation** - Email account created when user first syncs
2. **Bull MQ Background Jobs** - Redis-powered queue system
3. **Entity Extraction** - OpenAI extracts people, organizations, topics from emails
4. **Knowledge Graph** - Neo4j stores entity relationships
5. **Vector Embeddings** - pgvector for semantic search
6. **Graph RAG** - Query your emails with natural language

## System Architecture

```
User Signs In → Dashboard
     ↓
First Sync Triggered
     ↓
Bull MQ Queue (Redis)
     ↓
Email Sync Engine → Fetch from Gmail
     ↓
For Each Email:
  1. Store in PostgreSQL (Supabase)
  2. Queue Entity Extraction Job
     ↓
  3. Extract Entities (OpenAI)
  4. Build Knowledge Graph (Neo4j)
  5. Generate Embeddings (OpenAI)
  6. Store Vector (pgvector)
     ↓
User Queries → Graph RAG API → Intelligent Answers
```

## How to Run

### 1. Start Redis (Background Jobs)
```bash
brew services start redis
# Check it's running:
redis-cli ping  # Should return "PONG"
```

### 2. Start the Worker (Processes Background Jobs)
```bash
pnpm worker
```
**Keep this running in a separate terminal!** This processes:
- Email sync jobs
- Entity extraction jobs  
- Embedding generation
- Watch renewal jobs

### 3. Start the Next.js App
```bash
pnpm dev
```

### 4. Use the App

1. **Sign in** with Google (Gmail access)
2. **Go to Dashboard** - Account auto-created
3. **Click "Sync Emails"** - Triggers full sync
4. **Worker processes** in background:
   - Fetches emails from Gmail
   - Extracts entities
   - Builds knowledge graph
   - Generates embeddings
5. **Query with AI** - Use Graph RAG to ask questions

## Environment Variables

Required in `.env`:

```bash
# Database (Supabase)
DATABASE_URL=postgresql://...

# Redis (Local)
REDIS_HOST=localhost
REDIS_PORT=6379

# Neo4j (Cloud)
NEO4J_URI=neo4j+s://...
NEO4J_USERNAME=neo4j
NEO4J_PASSWORD=...

# OpenAI
OPENAI_API_KEY=sk-...

# Clerk Auth
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_...
CLERK_SECRET_KEY=sk_...

# Feature Flags
ENABLE_ENTITY_EXTRACTION=true
ENABLE_EMBEDDINGS=true
```

## pgvector Setup

Run this SQL in your Supabase SQL editor to enable vector search:

```sql
-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Add embedding column (if not exists)
ALTER TABLE email_messages 
ADD COLUMN IF NOT EXISTS embedding vector(1536);

-- Create fast similarity search index
CREATE INDEX IF NOT EXISTS email_messages_embedding_idx 
ON email_messages 
USING hnsw (embedding vector_cosine_ops)
WITH (m = 16, ef_construction = 64);
```

## Monitoring

### Check Queue Status
```bash
curl http://localhost:3000/api/queue/stats
```

### Check Sync Status  
```bash
curl http://localhost:3000/api/sync/status
```

### View Queue Dashboard
The worker terminal shows real-time job processing

## Troubleshooting

### Graph not showing / No entities?
**The graph is empty because entity extraction hasn't run yet!**

1. Check status:
   ```bash
   curl http://localhost:3000/api/knowledge-graph/status
   ```

2. Make sure worker is running:
   ```bash
   # In separate terminal
   pnpm worker
   ```

3. Check if emails are synced:
   ```bash
   curl http://localhost:3000/api/sync/status
   ```

4. If emails synced but no entities:
   - Check `ENABLE_ENTITY_EXTRACTION=true` in `.env`
   - Check worker terminal for errors
   - Check OpenAI API key is valid

5. Manual trigger (if needed):
   ```bash
   curl -X POST http://localhost:3000/api/sync
   ```

### Worker not processing jobs?
- Check Redis is running: `redis-cli ping`
- Check worker is running: `pnpm worker`
- Check feature flags in `.env`

### Entities not extracting?
- Check `ENABLE_ENTITY_EXTRACTION=true` in `.env`
- Check OpenAI API key is valid
- Check worker logs for errors

### Embeddings not generating?
- Check `ENABLE_EMBEDDINGS=true` in `.env`
- Check worker logs - embedding generation happens after entity extraction
- Check pgvector is enabled in Supabase

### Neo4j connection issues?
- Verify NEO4J_URI, NEO4J_USERNAME, NEO4J_PASSWORD
- Check if using Neo4j Aura (needs `neo4j+s://` protocol)

## How the System Works

### When a User Signs In:
1. Clerk authenticates with Google OAuth
2. User accesses dashboard
3. First time: `EmailSyncEngine.createForCurrentUser()` creates account
4. If `ENABLE_ENTITY_EXTRACTION=true`, queues initial sync job

### Email Sync Flow:
1. **Sync Job** added to Bull MQ queue
2. **Worker** picks up job
3. **EmailSyncEngine** fetches from Gmail API
4. Saves to `email_messages` and `email_threads` tables
5. For each message: queues entity extraction job

### Entity Extraction Flow:
1. **Entity Job** picked up by worker
2. Fetches message from database
3. **OpenAI** extracts entities (people, orgs, topics)
4. **Neo4j** stores entities and relationships
5. **OpenAI** generates embedding (1536 dimensions)
6. **pgvector** stores embedding for semantic search

### Graph RAG Query Flow:
1. User asks question in natural language
2. Generate query embedding
3. **Vector search** in pgvector (semantic similarity)
4. **Graph search** in Neo4j (entity relationships)
5. Merge results and rank by relevance
6. Build context from top emails
7. **OpenAI GPT-4** generates answer with citations
8. Return to user

## Next Steps

1. **Test it**: Sign in and trigger a sync
2. **Watch logs**: Worker terminal shows processing
3. **Query it**: Use AI dashboard to ask questions
4. **Scale it**: Adjust `maxThreads` in sync jobs

## Cost Estimates

Per 1000 emails processed:
- **Entity Extraction**: ~$0.05 (GPT-4o-mini)
- **Embeddings**: ~$0.002 (text-embedding-3-small)
- **Graph RAG Query**: ~$0.01-0.02 per query (GPT-4o)

**Total**: ~$0.05 per 1000 emails synced
