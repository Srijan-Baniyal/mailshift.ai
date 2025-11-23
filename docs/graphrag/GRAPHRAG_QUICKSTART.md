# 🚀 MailShift GraphRAG - Quick Start Guide

This guide will get you up and running with the automated GraphRAG system.

## Prerequisites

1. **PostgreSQL with pgvector** - For vector embeddings
2. **Neo4j** - For knowledge graph
3. **OpenAI API Key** - For embeddings and entity extraction
4. **Redis** (optional) - For background jobs and caching

## Setup Steps

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

**Required Variables:**
- `DATABASE_URL` - PostgreSQL connection with pgvector
- `NEO4J_URI`, `NEO4J_USERNAME`, `NEO4J_PASSWORD` - Neo4j credentials
- `OPENAI_API_KEY` - OpenAI API key
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` - Clerk auth

**GraphRAG Feature Flags:**
```env
ENABLE_ENTITY_EXTRACTION=true
ENABLE_GRAPH_RAG=true  
ENABLE_AUTO_EMBEDDINGS=true
GRAPHRAG_PROCESSING_INTERVAL_MINUTES=30
```

### 3. Setup Database

```bash
# Push schema to database (includes pgvector setup)
pnpm db:push

# Or run migrations
pnpm db:migrate
```

### 4. Start the App

```bash
pnpm dev
```

**That's it!** 🎉

## What Happens Automatically

When you run `pnpm dev`, the GraphRAG system automatically:

1. ✅ **Starts background processor** (after 5 seconds)
2. ✅ **Checks for emails without embeddings** (every 30 minutes)
3. ✅ **Generates embeddings** in batches of 50
4. ✅ **Extracts entities** from emails
5. ✅ **Builds knowledge graph** in Neo4j
6. ✅ **Processes new emails** as they're synced

### Initial Processing

On first run with existing emails:
- Processes up to 100 emails per cycle
- Generates embeddings: ~50 emails at a time
- Extracts entities: ~5 emails at a time
- Runs every 30 minutes (configurable)

## Monitoring

Check the console logs to see processing status:

```
🚀 Starting GraphRAG Background Processor...
✅ GraphRAG Processor started (interval: 30min)

📧 Processing emails for GraphRAG...
📬 Processing account: user@example.com
  📊 Missing embeddings: 243/500
  ⚙️  Generating embeddings for 100 emails...
  ✅ Generated 100 embeddings
  ⚙️  Extracting entities for 50 emails...
  ✅ Extracted entities for 50 emails

✅ GraphRAG processing complete in 45.3s
   Embeddings: 100
   Entities: 50
```

## Manual Commands (Optional)

If you want to process emails immediately:

```bash
# Generate embeddings for all emails
pnpm generate-embeddings --account-id 1

# Test the system
pnpm test-embeddings
pnpm test-hybrid

# Test entity extraction
pnpm test-extraction
```

## Disabling Auto-Processing

If you want manual control, set in `.env`:

```env
ENABLE_AUTO_EMBEDDINGS=false
ENABLE_ENTITY_EXTRACTION=false
```

Then use the manual scripts when needed.

## Cost Estimates

With `ENABLE_AUTO_EMBEDDINGS=true`:

- **Embeddings**: ~$0.002 per 1000 emails
- **Entity Extraction**: ~$0.01-0.02 per email (can be expensive!)

Consider setting `ENABLE_ENTITY_EXTRACTION=false` initially and running it manually for important emails.

## Troubleshooting

### "No embeddings found"
The background processor will automatically generate them. Wait 30 minutes or run:
```bash
pnpm generate-embeddings --account-id 1
```

### "GraphRAG processor already running"
Normal - means background processing is working. Check logs to see what it's doing.

### High API costs
- Reduce `GRAPHRAG_MAX_EMAILS_PER_RUN` (default: 100)
- Increase `GRAPHRAG_PROCESSING_INTERVAL_MINUTES` (default: 30)
- Set `ENABLE_ENTITY_EXTRACTION=false` to disable costly entity extraction

### Database connection errors
Ensure:
- PostgreSQL has pgvector extension installed
- Neo4j is running and accessible
- Connection strings in `.env` are correct

## Next Steps

1. Sync some emails from Gmail
2. Wait for background processing (or run manual scripts)
3. Open the AI Dashboard to query your emails
4. Ask questions like:
   - "Who have I been talking to about the budget?"
   - "Show me emails from last week about the project"
   - "What did John say about the deadline?"

The system will use hybrid retrieval (vector + graph + keyword) to find relevant emails and provide answers with source citations!

## Support

Check the [walkthrough.md](file:///.gemini/antigravity/brain/660a65f2-5a0b-492a-92cd-9cd5e9dd6239/walkthrough.md) for detailed documentation.
