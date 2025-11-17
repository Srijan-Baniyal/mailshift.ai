# 📧 MailShift.ai

**Transform your inbox into an intelligent knowledge graph.**  
AI-powered email management with Graph RAG for context-rich insights.

---

## 🚀 Overview

MailShift.ai reimagines email as a structured knowledge graph. Instead of searching through threads, ask natural language questions and get intelligent, context-aware answers.

**Ask questions like:**
- *“What decisions were made about Project Alpha last month?”*
- *“Who usually approves budget requests?”*
- *“Summarize all conversations where deadlines slipped.”*

---

## ✨ Key Features

- 🧠 **Graph RAG** - Context-aware AI that understands relationships between people, topics, and conversations
- 🔄 **Real-Time Sync** - Instant email updates via Gmail Watch API and background job queue
- 🗄️ **Local Storage** - All emails stored in PostgreSQL for instant access and offline capability
- 🎨 **Modern UI** - Next.js dashboard with rich editor and smooth animations
- 🔒 **Privacy-First** - Your data stays in your control
- 📈 **Scalable** - Designed to handle 1000+ concurrent users

---

## 🛠️ Tech Stack

### Frontend
- Next.js 15 (App Router)
- TailwindCSS 4.x
- Radix UI, shadcn/ui
- TipTap editor
- TanStack Query, Zustand

### Backend
- Node.js
- PostgreSQL + Drizzle ORM
- Clerk (auth)
- Bull + Redis (queues)
- Gmail API
- OpenAI SDK

### Infrastructure
- Google Cloud Pub/Sub
- Redis workers for background processing

---

## 📦 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL
- Redis
- Google Cloud project (Gmail API + Pub/Sub)
- Clerk account

### Installation

```bash
# 1. Clone the repository
git clone <repository-url>
cd mailshift

# 2. Install dependencies
pnpm install

# 3. Setup environment variables
cp .env.example .env
# Edit .env with your credentials

# 4. Setup database
pnpm db:push

# 5. Start Redis (if running locally)
brew services start redis  # macOS
# or
docker run -d -p 6379:6379 redis:alpine

# 6. Run development server
pnpm dev
```

### Environment Variables

See `.env.example` for all required variables. Key ones:

```env
# Database
DATABASE_URL=postgresql://...

# Clerk Authentication
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=...
CLERK_SECRET_KEY=...

# Gmail API
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# OpenAI
OPENAI_API_KEY=...
```

---

## 🏗️ Architecture

```
Gmail → Watch API → Pub/Sub → Webhook → Redis Queue → Workers → Database → UI
                                                          ↓
                                                     AI Processing
                                                          ↓
                                                   Knowledge Graph
```

### Core Components
1. Email Sync Engine (full + incremental)
2. Gmail Watch API for real-time updates
3. Bull + Redis background queue
4. PostgreSQL storage with optimized schema
5. Knowledge Graph (in progress)
6. Graph RAG (planned)

---

## 📚 Documentation
- See the status and progress in: [README.PROGRESS.md](./README.PROGRESS.md)

---

## 🔮 Roadmap

### ✅ Phase 1: Email Storage (Complete)
- Multi-tenant architecture, sync engine, storage, API endpoints

### ✅ Phase 2: Real-Time Sync (Complete)
- Gmail Watch API, Pub/Sub, queues, automated watch renewal

### 🚧 Phase 3: Knowledge Graph (In Progress)
- Entity extraction, relationships, graph storage and visualization

### 📋 Phase 4: Graph RAG (Planned)
- Vector search, subgraph retrieval, AI-powered insights

---

## 📜 License
All rights reserved. MailShift.ai is a closed-source project.

---

## 🌟 Vision
> **MailShift.ai — Not just email search. Your inbox, reimagined as a knowledge graph you can trust.**
