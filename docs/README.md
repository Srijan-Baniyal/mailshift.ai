# MailShift Documentation

Welcome to the MailShift documentation! This directory contains all setup guides, development documentation, and phase histories.

## 📚 Documentation Structure

### Setup & Getting Started
- **[QUICK_START.md](setup/QUICK_START.md)** - Quick start guide for new users
- **[SETUP.md](setup/SETUP.md)** - Comprehensive setup instructions
- **[START_HERE.md](setup/START_HERE.md)** - First steps and overview

### GraphRAG System
- **[GRAPHRAG_QUICKSTART.md](graphrag/GRAPHRAG_QUICKSTART.md)** - ⭐ **START HERE** for GraphRAG automation
- **[DEBUG_GRAPH.md](graphrag/DEBUG_GRAPH.md)** - Knowledge graph debugging guide
- **[TEST_EXTRACTION.md](graphrag/TEST_EXTRACTION.md)** - Entity extraction testing

### Phase History
Historical documentation from each development phase:
- PHASE3 - Neo4j knowledge graph integration
- PHASE4 - Security and authentication improvements  
- Security implementation summaries
- Progress reports

---

## 🚀 Quick Start (TL;DR)

**Just want to get started? Run:**

```bash
# 1. Install dependencies
pnpm install

# 2. Set up environment
cp .env.example .env
# Edit .env with your credentials

# 3. Start the app
pnpm dev
```

**GraphRAG auto-processes emails in the background!** ✨

Everything just works. See [graphrag/GRAPHRAG_QUICKSTART.md](graphrag/GRAPHRAG_QUICKSTART.md) for details.

---

## 📋 What is MailShift?

MailShift transforms your email into a queryable knowledge graph. Ask questions in natural language and get answers backed by your actual emails.

**Features:**
- 🧠 **Knowledge Graph** - Neo4j-powered entity and relationship extraction
- 🔍 **Hybrid Search** - Vector embeddings + graph + keyword search
- 💬 **AI Chat** - Ask questions about your inbox
- 📊 **Source Attribution** - Every answer cites specific emails
- 🔄 **Auto-Processing** - Background embedding & entity extraction

---

## 🛠️ Technology Stack

- **Frontend**: Next.js 15, React 19, TypeScript
- **Database**: PostgreSQL with pgvector
- **Vector Storage**: pgvector for embeddings
- **Knowledge Graph**: Neo4j
- **AI**: OpenAI (embeddings + GPT)
- **Auth**: Clerk
- **Email**: Gmail API
- **Background Jobs**: Bull + Redis

---

## 📖 Key Documentation

### For New Users
1. Read [setup/QUICK_START.md](setup/QUICK_START.md) to get started
2. Configure your environment following [setup/SETUP.md](setup/SETUP.md)
3. Enable GraphRAG following [graphrag/GRAPHRAG_QUICKSTART.md](graphrag/GRAPHRAG_QUICKSTART.md)

### For Developers
1. **Entity Extraction**: See [graphrag/TEST_EXTRACTION.md](graphrag/TEST_EXTRACTION.md)
2. **Knowledge Graph**: See [graphrag/DEBUG_GRAPH.md](graphrag/DEBUG_GRAPH.md)
3. **Phase History**: Check `phase-history/` for implementation details

---

## 🔧 GraphRAG System (New!)

The GraphRAG system automatically:
- Generates vector embeddings for semantic search
- Extracts entities (people, topics, organizations) from emails
- Builds a knowledge graph in Neo4j
- Enables intelligent hybrid retrieval

Read the [GraphRAG Quick Start Guide](graphrag/GRAPHRAG_QUICKSTART.md) to learn more.

---

## 💡 Common Tasks

### Generate Embeddings
```bash
pnpm generate-embeddings --account-id 1
```

### Test GraphRAG
```bash
pnpm test-hybrid
pnpm test-embeddings
pnpm test-extraction
```

### Debug Knowledge Graph
```bash
# See graphrag/DEBUG_GRAPH.md
```

---

## 🐛 Troubleshooting

### No embeddings generated
- Check `ENABLE_AUTO_EMBEDDINGS=true` in `.env`
- Wait 30 minutes for background processing
- Or run `pnpm generate-embeddings --account-id 1`

### Entity extraction not working
- Check `ENABLE_ENTITY_EXTRACTION=true` in `.env`
- Verify `OPENAI_API_KEY` is set
- Check console logs for errors

### Neo4j connection issues
- Verify `NEO4J_URI`, `NEO4J_USERNAME`, `NEO4J_PASSWORD` in `.env`
- Ensure Neo4j is running
- Test connection in Neo4j Browser

---

## 📝 Environment Variables

See `.env.example` for all available options. Key variables:

```env
# Required
DATABASE_URL=postgresql://...
NEO4J_URI=neo4j+s://...
OPENAI_API_KEY=sk-...
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_...
CLERK_SECRET_KEY=sk_...

# GraphRAG Features
ENABLE_AUTO_EMBEDDINGS=true
ENABLE_ENTITY_EXTRACTION=true
ENABLE_GRAPH_RAG=true
GRAPHRAG_PROCESSING_INTERVAL_MINUTES=30
```

---

## 🤝 Contributing

When adding documentation:
1. Place setup guides in `docs/setup/`
2. Place GraphRAG docs in `docs/graphrag/`
3. Update this README with links
4. Keep docs concise and action-oriented

---

## 📚 Additional Resources

- **Main README**: [../README.md](../README.md)
- **Walkthrough**: [../.gemini/antigravity/brain/.../walkthrough.md](../.gemini/antigravity/brain/660a65f2-5a0b-492a-92cd-9cd5e9dd6239/walkthrough.md)
- **Implementation Plan**: [../.gemini/antigravity/brain/.../implementation_plan.md](../.gemini/antigravity/brain/660a65f2-5a0b-492a-92cd-9cd5e9dd6239/implementation_plan.md)

---

**Need help?** Check the relevant documentation above or ask in the chat!
