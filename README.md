# 📧 MailShift.ai  

**Your Inbox, Reimagined as a Knowledge Graph.**  
Privacy-first. AI-powered. Hackathon-ready.  

---

## 🚀 What is MailShift.ai?  

MailShift.ai transforms your messy inbox into a **structured knowledge graph** you can query like a brain.  

Instead of searching emails, you can ask:  

- *“What decisions were made about Project Alpha last month?”*
- *“Who usually approves budget requests?”*  
- *“Summarize all conversations where deadlines slipped.”*  

Behind the scenes, MailShift.ai uses **Graph RAG (Graph-based Retrieval-Augmented Generation)** to connect people, topics, and threads — giving you **context-rich, privacy-conscious insights**.  

---

## ✨ Why MailShift.ai?  

- 🔒 **Privacy-First** → Run locally with a self-hosted 120B model or hybrid with OpenAI.  
- 🧠 **Graph RAG > Vector RAG** → Understands relationships, not just keywords.  
- ⚡ **Hackathon-Ready** → Built with Next.js, Tailwind, GSAP, and OpenAI SDK.  
- 🎨 **Visual Wow Factor** → Interactive graph visualization of your inbox.  
- 📈 **Scalable** → Works for personal inboxes, teams, or enterprise knowledge graphs.  

---

## 🛠️ Tech Stack  

- **Frontend** → Next.js + TailwindCSS + GSAP (beautiful graph animations)  
- **Backend** → Node.js + OpenAI SDK (embeddings + reasoning)  
- **Graph Database** → Neo4j  
- **LLM Options** →  
  - OpenAI GPT models (fast prototyping)  
  - Self-hosted 120B open-source model (privacy mode)  

---

## ⚙️ How It Works  

1. **Ingest Emails** → Parse inbox (IMAP/Gmail API).  
2. **Entity Extraction** → Identify people, topics, threads, attachments.  
3. **Graph Building** → Store relationships in Neo4j.  
4. **Query with AI** → Use Graph RAG + LLM to answer natural language questions.  
5. **Visualize** → See your inbox as a living, interactive graph.  

---

## 🎥 Demo Flow (Hackathon Pitch)  

1. Upload a sample inbox.  
2. Ask: *“Who’s blocking the design review?”* → Graph lights up.  
3. Ask: *“Timeline of budget approvals?”* → Graph reconstructs the story.  
4. Toggle **Privacy Mode** → Switch between OpenAI + local 120B model.  
5. Judges go: 🤯  

---

## 📦 Quick Start  

```bash
# 1. Clone the repo (private)
git clone <your-private-repo-url>
cd mailshift.ai

# 2. Install dependencies
pnpm install

# 3. Setup environment
cp .env.example .env
# Add your OpenAI API key + DB connection string

# 4. Run the dev server
pnpm run dev
```

---

## 🔮 Future Vision  

- 📊 Team-wide knowledge graphs (Slack, Notion, GitHub issues).  
- 🧩 Plugins for Jira, Trello, Linear.  
- 🧠 Memory Mode → Detect recurring patterns (e.g., “remind me if deadlines slip again”).  
- 🔐 End-to-end encrypted local mode.  

---

## 📜 License  

All rights reserved. MailShift.ai is a closed-source project.  

---

## 🌟 Hackathon Tagline  

> **MailShift.ai — Not just email search. Your inbox, reimagined as a knowledge graph you can trust.**
