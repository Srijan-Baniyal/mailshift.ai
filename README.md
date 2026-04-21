# mailshift.ai (Archived)

mailshift.ai was an attempt to turn a noisy inbox into a structured, queryable memory system.

Instead of searching by keywords and digging through long threads, the goal was to model email as a living knowledge graph: people, organizations, projects, decisions, deadlines, and relationships across time.

This repository is now public and archived as a full snapshot of that work.

## Project Status

- Status: Archived (read-only)
- Maintenance: No active development
- Purpose now: Reference implementation, learning resource, and historical snapshot

## What Mailshift Was

mailshift.ai connected Gmail, PostgreSQL, Neo4j, and OpenAI into one pipeline:

1. Sync emails from Gmail.
2. Store messages and metadata in PostgreSQL.
3. Extract entities and relationships into Neo4j.
4. Generate embeddings for semantic retrieval.
5. Answer natural language questions with GraphRAG using both graph context and text context.

In product terms, it was an AI-native email intelligence layer built on top of your existing inbox.

## Why I Built It

I built this because traditional email interfaces fail at context.

- Search is literal, but work is relational.
- Important decisions are buried in fragmented threads.
- Follow-ups, responsibilities, and dependencies are hard to reconstruct.

I wanted a system that could answer questions like:

- Who have I been discussing a specific project with?
- What commitments were made last month?
- Which conversations connect to this decision?

mailshift.ai was my way of testing whether an inbox could behave more like a knowledge engine than a message list.

## Why I Am Open-Sourcing It

I am open-sourcing this project because the implementation still has practical value even though development has stopped.

- It shows a complete GraphRAG-style architecture in a real product context.
- It can save others weeks of trial and error around queues, extraction, retrieval, and graph modeling.
- It documents design decisions, tradeoffs, and failure points that are useful for future builders.

If this code helps someone build a better version, then the project continues to be useful.

## Why I Am Archiving It

I am archiving this repository intentionally.

- The current architecture reached the end of what I wanted from this iteration.
- Continuing incremental changes here would add maintenance overhead without matching long-term direction.
- I want to preserve this codebase as a stable reference rather than let it drift in a half-maintained state.

This archive marks a clean end to one version of the idea.

## Core Stack

- Frontend: Next.js (App Router), React, TypeScript, Tailwind
- Auth: Clerk
- Relational storage: PostgreSQL + Drizzle
- Graph storage: Neo4j
- Queue and jobs: Redis + Bull/BullMQ worker
- AI: OpenAI (embeddings + extraction/rag components)
- Email integration: Gmail API + webhook/watch flow

## Strengths

- End-to-end architecture: sync, storage, extraction, retrieval, and query were wired into one usable system.
- Strong technical depth: combined relational data, graph data, vector search, and LLM orchestration in one product.
- Real-world integration: Gmail watch/webhook + worker pipeline handled practical async ingestion and processing needs.
- Explainability direction: GraphRAG approach made it easier to reason about why an answer was returned.
- Useful reference value: this codebase documents implementation patterns many early AI products struggle with.

## Weaknesses

- Operational complexity: running and maintaining PostgreSQL, Neo4j, Redis, background workers, and external APIs increased overhead.
- Cost and latency tradeoffs: extraction and embedding pipelines depend on paid model calls and can become slow at scale.
- Quality variance risk: entity extraction and relationship mapping can drift without continuous evaluation and tuning.
- Heavy infrastructure for solo iteration: architecture maturity outpaced what was sustainable for ongoing maintenance in this phase.
- Product scope spread: combining many hard systems at once made long-term polishing and focus harder.

## Learning Highlights

- Retrieval quality is mostly a data problem first, and a prompt problem second.
- Graph context is valuable when questions depend on relationships, not just keywords.
- Async pipelines must be designed for retries, idempotency, and partial failure from day one.
- Queue and worker observability is not optional; without it, debugging becomes guesswork.
- LLM features improve quickly, but infra complexity compounds quickly too.
- Building fewer things deeply is often better than building many things broadly.

## Practical Reuse Notes

If you are using this archive as a starter, these parts tend to be most useful:

- Ingestion and sync patterns: Gmail integration + webhook/watch + background worker model.
- Data modeling reference: PostgreSQL for canonical records + Neo4j for relationship exploration.
- Retrieval path ideas: hybrid graph + semantic retrieval for richer answer grounding.
- Diagnostics and scripts: utility scripts in scripts can speed up local debugging and validation.

Recommended order if you fork:

1. Make ingestion stable first.
2. Add retrieval next.
3. Add graph enrichment after core retrieval works.
4. Add UI polish last.

This order keeps feedback loops short and reduces early operational drag.

## Repository Highlights

- [app](app): Next.js routes, pages, and API handlers
- [components](components): UI and dashboard components
- [lib](lib): Email sync, graph-rag, knowledge graph, queues, security
- [database](database): Drizzle schema and database clients
- [scripts](scripts): Workers, tests, diagnostics, and utility scripts
- [docs](docs): Setup notes, GraphRAG notes, and phase history

## Running It Locally (Best Effort)

This repository is archived, but you can still run it for exploration.

Prerequisites:

- Node.js + pnpm
- PostgreSQL
- Neo4j
- Redis
- Gmail API credentials
- Clerk credentials
- OpenAI API key

Setup:

1. Install dependencies.
2. Copy [.env.example](.env.example) to .env and fill in required values.
3. Push database schema.
4. Start the app.
5. In another terminal, run the worker.

Commands:

```bash
pnpm install
pnpm db:push
pnpm dev
pnpm worker
```

Useful scripts:

```bash
pnpm test-extraction
pnpm test-embeddings
pnpm test-hybrid
pnpm generate-embeddings
```

## Known Caveats

- This is an archived snapshot, not a production-supported release.
- Some integrations may require updated credentials/APIs since active development ended.
- Expect to adapt environment configuration if running this long after archive date.

## For Builders Who Want to Fork

If you want to build on this, start by understanding the data flow end-to-end:

1. Gmail sync
2. Queue processing
3. Entity extraction and graph writes
4. Embedding generation and retrieval
5. GraphRAG query path

Then simplify aggressively before extending features.

## Final Note

mailshift.ai was an important build for me. It proved that inbox intelligence can be modeled as graph + retrieval, and it clarified what a better second version should look like.

Open-sourcing and archiving this is not abandoning the idea. It is documenting one completed chapter so the next one can start cleaner.
