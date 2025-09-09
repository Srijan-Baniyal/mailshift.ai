# 📧 Email Storage + Knowledge Graph + Graph RAG Architecture

## 🎯 Project Overview

Building a **Gmail client with AI-powered knowledge graphs** that can scale to 1000+ users, stores emails locally for instant access, and provides Graph RAG capabilities for intelligent email insights.

### Key Goals

- Replace direct Gmail API calls with local database storage
- Real-time sync using Gmail Watch API + Pub/Sub
- Multi-tenant architecture using Clerk user IDs
- Knowledge graph extraction from email content
- Graph RAG for intelligent email insights
- Scalable to 1000+ users with horizontal scaling
- Integrate with existing dashboard (no separate /email routes)

---

## 🏗️ Core Architecture

### Technology Stack

- **Database**: PostgreSQL (Supabase) with Drizzle ORM
- **Authentication**: Clerk with Google OAuth integration
- **Email API**: Gmail API + Gmail Watch API (Google Pub/Sub)
- **AI**: Entity extraction + Knowledge graph + Graph RAG
- **Frontend**: Next.js (integrate with existing dashboard)
- **Caching**: Redis for high-frequency data
- **Queue**: Bull/BullMQ for background job processing
- **Infrastructure**: Kubernetes for auto-scaling

### Data Flow

Gmail → Watch API → Pub/Sub → Webhook → Sync Engine → PostgreSQL → Dashboard UI
 ↘ AI Processing → Knowledge Graph
 ↘ Queue System → Background Jobs

```

### Core Philosophy
- **Database-First**: Store everything locally for instant access
- **Push-Driven**: Use Gmail Watch API instead of polling
- **Multi-Layer Caching**: Database → Redis → Client-side
- **User Isolation**: Complete data separation per Clerk user
- **Horizontal Scaling**: Shard across multiple instances

---

## 📊 Database Schema

### Core Tables

#### User Email Accounts
```sql
CREATE TABLE email_accounts (
  id SERIAL PRIMARY KEY,
  clerk_user_id VARCHAR(255) NOT NULL,        -- Clerk user ID for isolation
  email_address VARCHAR(255) NOT NULL,        -- User's Gmail address
  display_name VARCHAR(255),
  provider VARCHAR(50) DEFAULT 'gmail',
  
  -- OAuth tokens (encrypted)
  access_token_encrypted TEXT,
  refresh_token_encrypted TEXT,
  token_expires_at TIMESTAMP,
  
  -- Sync state
  last_history_id VARCHAR(255),               -- Gmail History API tracking
  last_full_sync_at TIMESTAMP,
  last_incremental_sync_at TIMESTAMP,
  sync_status VARCHAR(50) DEFAULT 'pending',  -- pending, syncing, completed, error
  sync_error_message TEXT,
  
  -- Statistics
  total_threads INTEGER DEFAULT 0,
  total_messages INTEGER DEFAULT 0,
  storage_used_mb REAL DEFAULT 0,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  last_active_at TIMESTAMP DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT unique_user_email UNIQUE (clerk_user_id, email_address)
);

-- Indexes for performance at scale
CREATE INDEX idx_email_accounts_clerk_user ON email_accounts(clerk_user_id);
CREATE INDEX idx_email_accounts_email ON email_accounts(email_address);
CREATE INDEX idx_email_accounts_sync_status ON email_accounts(sync_status);
```

#### Email Threads (Partitioned by User)

```sql
CREATE TABLE email_threads (
  id SERIAL PRIMARY KEY,
  account_id INTEGER REFERENCES email_accounts(id) ON DELETE CASCADE,
  
  -- Gmail identifiers
  gmail_thread_id VARCHAR(255) NOT NULL,
  
  -- Thread metadata
  subject TEXT,
  clean_subject TEXT,                          -- Cleaned for grouping (remove Re:, Fwd:)
  snippet TEXT,
  
  -- Message counts and status
  message_count INTEGER DEFAULT 1,
  unread_count INTEGER DEFAULT 0,
  has_attachments BOOLEAN DEFAULT FALSE,
  is_important BOOLEAN DEFAULT FALSE,
  
  -- Timing information
  first_message_date TIMESTAMP,
  last_message_date TIMESTAMP,
  last_message_internal_date VARCHAR(255),
  
  -- Participants (optimized for search)
  participant_emails JSONB,                   -- Array of email addresses
  participant_names JSONB,                    -- Array of display names
  participant_count INTEGER DEFAULT 1,
  
  -- Latest message info (denormalized for performance)
  latest_sender_email VARCHAR(255),
  latest_sender_name VARCHAR(255),
  
  -- Labels and categories
  gmail_labels JSONB,                         -- Array of Gmail label IDs
  custom_labels JSONB,                        -- User-defined labels
  
  -- AI-extracted metadata
  extracted_topics JSONB,                     -- AI-detected topics
  extracted_entities JSONB,                   -- AI-detected entities
  sentiment_score REAL,                       -- Overall thread sentiment
  priority_score REAL,                        -- AI-calculated priority
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT unique_account_thread UNIQUE (account_id, gmail_thread_id)
);

-- Critical indexes for performance with millions of threads
CREATE INDEX idx_email_threads_account ON email_threads(account_id);
CREATE INDEX idx_email_threads_account_date ON email_threads(account_id, last_message_date DESC);
CREATE INDEX idx_email_threads_gmail_id ON email_threads(account_id, gmail_thread_id);
CREATE INDEX idx_email_threads_unread ON email_threads(account_id, unread_count) WHERE unread_count > 0;
CREATE INDEX idx_email_threads_important ON email_threads(account_id, is_important) WHERE is_important = TRUE;
CREATE INDEX idx_email_threads_sender ON email_threads(latest_sender_email);

-- Full-text search indexes
CREATE INDEX idx_email_threads_subject_search ON email_threads USING GIN (to_tsvector('english', subject));
CREATE INDEX idx_email_threads_snippet_search ON email_threads USING GIN (to_tsvector('english', snippet));

-- Composite indexes for common queries
CREATE INDEX idx_email_threads_user_unread_date ON email_threads(account_id, unread_count, last_message_date DESC);
```

#### Email Messages (Detailed Storage)

```sql
CREATE TABLE email_messages (
  id SERIAL PRIMARY KEY,
  account_id INTEGER REFERENCES email_accounts(id) ON DELETE CASCADE,
  thread_id INTEGER REFERENCES email_threads(id) ON DELETE CASCADE,
  
  -- Gmail identifiers
  gmail_message_id VARCHAR(255) NOT NULL,
  gmail_thread_id VARCHAR(255) NOT NULL,
  
  -- Message metadata
  subject TEXT,
  snippet TEXT,
  
  -- Sender information
  sender_email VARCHAR(255),
  sender_name VARCHAR(255),
  
  -- Recipients (structured for efficient queries)
  to_recipients JSONB,                        -- [{email, name}]
  cc_recipients JSONB,                        -- [{email, name}]
  bcc_recipients JSONB,                       -- [{email, name}]
  all_recipients JSONB,                       -- Flattened for search
  
  -- Timing
  date_sent TIMESTAMP,
  date_received TIMESTAMP DEFAULT NOW(),
  internal_date VARCHAR(255),
  
  -- Content preview (for search without full content)
  body_preview TEXT,                          -- First 1000 characters
  body_word_count INTEGER,
  
  -- Attachments
  has_attachments BOOLEAN DEFAULT FALSE,
  attachment_count INTEGER DEFAULT 0,
  attachment_info JSONB,                      -- [{filename, size, type, id}]
  total_attachment_size INTEGER DEFAULT 0,
  
  -- Labels and status
  gmail_labels JSONB,
  is_unread BOOLEAN DEFAULT FALSE,
  is_important BOOLEAN DEFAULT FALSE,
  is_starred BOOLEAN DEFAULT FALSE,
  
  -- AI processing results
  extracted_entities JSONB,
  extracted_topics JSONB,
  sentiment_score REAL,
  language_detected VARCHAR(10),
  
  -- Performance optimization
  message_size INTEGER,                       -- Size in bytes
  processing_status VARCHAR(50) DEFAULT 'pending', -- pending, processed, failed
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT unique_account_message UNIQUE (account_id, gmail_message_id)
);

-- Indexes optimized for millions of messages per user
CREATE INDEX idx_email_messages_account ON email_messages(account_id);
CREATE INDEX idx_email_messages_thread ON email_messages(thread_id, date_sent DESC);
CREATE INDEX idx_email_messages_account_date ON email_messages(account_id, date_sent DESC);
CREATE INDEX idx_email_messages_gmail_id ON email_messages(account_id, gmail_message_id);
CREATE INDEX idx_email_messages_sender ON email_messages(sender_email, date_sent DESC);
CREATE INDEX idx_email_messages_unread ON email_messages(account_id, is_unread) WHERE is_unread = TRUE;

-- Search indexes
CREATE INDEX idx_email_messages_body_search ON email_messages USING GIN (to_tsvector('english', body_preview));

-- Composite indexes for common filters
CREATE INDEX idx_email_messages_user_unread_date ON email_messages(account_id, is_unread, date_sent DESC);
CREATE INDEX idx_email_messages_user_important_date ON email_messages(account_id, is_important, date_sent DESC);
```

#### Email Content (Stored Separately for Performance)

```sql
CREATE TABLE email_content (
  id SERIAL PRIMARY KEY,
  message_id INTEGER REFERENCES email_messages(id) ON DELETE CASCADE,
  
  -- Full content
  html_content TEXT,
  text_content TEXT,
  raw_headers JSONB,
  
  -- Content metadata
  content_size INTEGER,
  content_hash VARCHAR(64),                   -- For deduplication
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_email_content_message ON email_content(message_id);
CREATE INDEX idx_email_content_hash ON email_content(content_hash);
```

### Knowledge Graph Tables

#### Entities Extracted from Emails

```sql
CREATE TABLE knowledge_entities (
  id SERIAL PRIMARY KEY,
  account_id INTEGER REFERENCES email_accounts(id) ON DELETE CASCADE,
  
  -- Entity details
  entity_type VARCHAR(50),                    -- person, organization, topic, project, event, location
  entity_name VARCHAR(255),
  normalized_name VARCHAR(255),              -- For matching variations
  
  -- Entity metadata
  aliases JSONB,                             -- Alternative names/spellings
  metadata JSONB,                            -- Type-specific data
  confidence_score REAL,
  
  -- Statistics
  mention_count INTEGER DEFAULT 1,
  first_mention_date TIMESTAMP,
  last_mention_date TIMESTAMP,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT unique_account_entity UNIQUE (account_id, entity_type, normalized_name)
);

CREATE INDEX idx_knowledge_entities_account ON knowledge_entities(account_id);
CREATE INDEX idx_knowledge_entities_type ON knowledge_entities(entity_type);
CREATE INDEX idx_knowledge_entities_name ON knowledge_entities(normalized_name);
CREATE INDEX idx_knowledge_entities_account_type ON knowledge_entities(account_id, entity_type);
```

#### Relationships Between Entities

```sql
CREATE TABLE entity_relationships (
  id SERIAL PRIMARY KEY,
  account_id INTEGER REFERENCES email_accounts(id) ON DELETE CASCADE,
  
  source_entity_id INTEGER REFERENCES knowledge_entities(id) ON DELETE CASCADE,
  target_entity_id INTEGER REFERENCES knowledge_entities(id) ON DELETE CASCADE,
  
  -- Relationship details
  relationship_type VARCHAR(100),            -- works_with, mentions, collaborates_on, etc.
  strength REAL,                             -- 0.0 to 1.0
  confidence REAL,                           -- How sure we are about this relationship
  
  -- Context and evidence
  context JSONB,                             -- Additional relationship data
  evidence_count INTEGER DEFAULT 1,          -- How many emails support this
  
  -- Timestamps
  first_seen_at TIMESTAMP,
  last_seen_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT unique_account_relationship UNIQUE (account_id, source_entity_id, target_entity_id, relationship_type)
);

CREATE INDEX idx_entity_relationships_account ON entity_relationships(account_id);
CREATE INDEX idx_entity_relationships_source ON entity_relationships(source_entity_id);
CREATE INDEX idx_entity_relationships_target ON entity_relationships(target_entity_id);
CREATE INDEX idx_entity_relationships_type ON entity_relationships(relationship_type);
```

#### Links Between Emails and Entities

```sql
CREATE TABLE email_entity_links (
  id SERIAL PRIMARY KEY,
  account_id INTEGER REFERENCES email_accounts(id) ON DELETE CASCADE,
  message_id INTEGER REFERENCES email_messages(id) ON DELETE CASCADE,
  entity_id INTEGER REFERENCES knowledge_entities(id) ON DELETE CASCADE,
  
  -- Link details
  relevance_score REAL,                      -- How relevant is this entity to this email
  context_snippet TEXT,                      -- Text where entity was found
  extraction_method VARCHAR(50),             -- AI model used, manual, etc.
  
  -- Position in email
  position_start INTEGER,
  position_end INTEGER,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_email_entity_links_account ON email_entity_links(account_id);
CREATE INDEX idx_email_entity_links_message ON email_entity_links(message_id);
CREATE INDEX idx_email_entity_links_entity ON email_entity_links(entity_id);
CREATE INDEX idx_email_entity_links_account_entity ON email_entity_links(account_id, entity_id);
```

### Sync and Processing Tables

#### Sync Jobs and Status

```sql
CREATE TABLE sync_jobs (
  id SERIAL PRIMARY KEY,
  account_id INTEGER REFERENCES email_accounts(id) ON DELETE CASCADE,
  
  -- Job details
  job_type VARCHAR(50),                      -- full_sync, incremental_sync, entity_extraction
  status VARCHAR(50) DEFAULT 'pending',     -- pending, running, completed, failed
  priority INTEGER DEFAULT 5,               -- 1-10, lower = higher priority
  
  -- Progress tracking
  total_items INTEGER DEFAULT 0,
  processed_items INTEGER DEFAULT 0,
  failed_items INTEGER DEFAULT 0,
  
  -- Timing
  started_at TIMESTAMP,
  completed_at TIMESTAMP,
  estimated_completion_at TIMESTAMP,
  
  -- Error handling
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  max_retries INTEGER DEFAULT 3,
  
  -- Job-specific data
  job_data JSONB,                           -- Configuration and parameters
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_sync_jobs_account ON sync_jobs(account_id);
CREATE INDEX idx_sync_jobs_status ON sync_jobs(status);
CREATE INDEX idx_sync_jobs_type ON sync_jobs(job_type);
CREATE INDEX idx_sync_jobs_priority ON sync_jobs(priority, created_at);
```

#### User Usage Analytics and Quotas

```sql
CREATE TABLE user_usage_stats (
  id SERIAL PRIMARY KEY,
  clerk_user_id VARCHAR(255) NOT NULL,
  
  -- Current month stats
  month_year VARCHAR(7),                     -- "2024-01"
  
  -- API usage
  api_calls_count INTEGER DEFAULT 0,
  sync_jobs_count INTEGER DEFAULT 0,
  ai_processing_count INTEGER DEFAULT 0,
  
  -- Storage usage
  emails_stored INTEGER DEFAULT 0,
  storage_used_mb REAL DEFAULT 0,
  
  -- Quotas (plan-based)
  max_emails_allowed INTEGER DEFAULT 10000,
  max_storage_allowed_mb REAL DEFAULT 1000,
  max_api_calls_allowed INTEGER DEFAULT 10000,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT unique_user_month UNIQUE (clerk_user_id, month_year)
);

CREATE INDEX idx_user_usage_stats_user ON user_usage_stats(clerk_user_id);
CREATE INDEX idx_user_usage_stats_month ON user_usage_stats(month_year);
```

---

## ⚡ Real-Time Synchronization Strategy

### Gmail Watch API Integration

#### Push-Based Updates (Not Polling)

```typescript
// Setup Gmail Watch for real-time notifications
await gmail.users.watch({
  userId: 'me',
  requestBody: {
    topicName: 'projects/your-project/topics/gmail-notifications',
    labelIds: ['INBOX', 'SENT', 'UNREAD'],
    labelFilterAction: 'include'
  }
});
```

#### Google Cloud Pub/Sub Flow

1. **Gmail Change** → User receives/sends email
2. **Push Notification** → Google sends to Pub/Sub topic
3. **Webhook Trigger** → `/api/gmail-webhook` receives notification
4. **Incremental Sync** → Only fetch changed emails using History API
5. **Database Update** → Store changes locally
6. **UI Refresh** → Real-time updates to dashboard

#### History API Incremental Sync

```typescript
// Track Gmail's historyId to sync only changes
const historyResponse = await gmail.users.history.list({
  userId: 'me',
  startHistoryId: lastKnownHistoryId,
  historyTypes: ['messageAdded', 'messageDeleted', 'labelAdded', 'labelRemoved']
});

// Process only the changes
for (const history of historyResponse.history || []) {
  if (history.messagesAdded) {
    await processNewMessages(history.messagesAdded);
  }
  if (history.messagesDeleted) {
    await deleteMessages(history.messagesDeleted);
  }
  if (history.labelsAdded || history.labelsRemoved) {
    await updateMessageLabels(history);
  }
}
```

---

## 🔧 Implementation Architecture

### Email Sync Engine with Clerk Integration

```typescript
// lib/email-sync-engine.ts
export class EmailSyncEngine {
  private accountId: number;
  private clerkUserId: string;

  static async createForCurrentUser(): Promise<EmailSyncEngine> {
    const { userId } = await auth();
    if (!userId) throw new Error("Not authenticated");

    // Get or create email account linked to Clerk user
    let account = await db.select().from(emailAccounts)
      .where(eq(emailAccounts.clerkUserId, userId));

    if (account.length === 0) {
      // Create new account - get email from Clerk
      const { clerkClient } = await import('@clerk/nextjs/server');
      const client = await clerkClient();
      const user = await client.users.getUser(userId);
      const primaryEmail = user.emailAddresses.find(e => e.id === user.primaryEmailAddressId);
      
      const [newAccount] = await db.insert(emailAccounts).values({
        clerkUserId: userId,
        emailAddress: primaryEmail.emailAddress,
      }).returning();
      
      account = [newAccount];
    }

    return new EmailSyncEngine(account[0].id, userId);
  }

  async performFullSync(maxThreads = 1000): Promise<SyncResult> {
    // Initial sync - gets all threads from Gmail
    const folders = ['INBOX', 'SENT', 'DRAFT', 'TRASH', 'SPAM'];
    
    for (const folder of folders) {
      await this.syncFolder(folder, maxThreads);
    }
  }

  async performIncrementalSync(historyId?: string): Promise<SyncResult> {
    // Only sync changes since last historyId
    const lastHistoryId = historyId || this.account.lastHistoryId;
    
    const historyResponse = await gmailApi.getHistory({
      startHistoryId: lastHistoryId
    });
    
    // Process only the changes
    await this.processHistoryChanges(historyResponse.history);
  }
}
```

### API Routes with Multi-User Support

```typescript
// app/api/emails/route.ts
export async function GET(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Get user's email account
  const account = await db.select().from(emailAccounts)
    .where(eq(emailAccounts.clerkUserId, userId));

  if (account.length === 0) {
    return NextResponse.json({
      success: true,
      data: { threads: [] },
      message: "No email account found. Please sync first."
    });
  }

  // Get threads for THIS user only
  const threads = await db.select()
    .from(emailThreads)
    .where(eq(emailThreads.accountId, account[0].id))
    .orderBy(desc(emailThreads.lastMessageDate))
    .limit(50);

  return NextResponse.json({
    success: true,
    data: { threads: transformedThreads },
    source: 'database'
  });
}

// app/api/sync/route.ts
export async function POST() {
  try {
    const syncEngine = await EmailSyncEngine.createForCurrentUser();
    const result = await syncEngine.performQuickSync();
    
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// app/api/gmail-webhook/route.ts
export async function POST(request: NextRequest) {
  const notification = await request.json();
  
  // Extract user info and trigger incremental sync
  const { emailAddress, historyId } = notification.message.data;
  
  // Find user account and sync only their changes
  const account = await db.select().from(emailAccounts)
    .where(eq(emailAccounts.emailAddress, emailAddress));
  
  if (account.length > 0) {
    const syncEngine = new EmailSyncEngine(account[0].id, account[0].clerkUserId);
    await syncEngine.performIncrementalSync(historyId);
  }
  
  return NextResponse.json({ success: true });
}
```

---

## 🧠 Knowledge Graph + Graph RAG Implementation

### Entity Extraction Pipeline

```typescript
// lib/knowledge-extractor.ts
export class KnowledgeExtractor {
  async extractEntitiesFromEmail(message: EmailMessage): Promise<Entity[]> {
    const text = `${message.subject} ${message.bodyPreview}`;
    
    // Use AI/NLP to extract entities
    const entities = await this.nlpService.extractEntities(text);
    
    const extractedEntities: Entity[] = [];
    
    for (const entity of entities) {
      const knowledgeEntity = await this.createOrUpdateEntity({
        accountId: message.accountId,
        type: entity.type,
        name: entity.name,
        confidence: entity.confidence,
        metadata: {
          source: 'email',
          messageId: message.id,
          context: entity.context
        }
      });
      
      extractedEntities.push(knowledgeEntity);
    }
    
    return extractedEntities;
  }

  async buildRelationshipGraph(accountId: number): Promise<void> {
    // Analyze communication patterns
    const communicationPatterns = await this.analyzeCommunicationPatterns(accountId);
    
    // Extract project relationships from email content
    const projectRelationships = await this.extractProjectRelationships(accountId);
    
    // Build organizational chart from email signatures and domains
    const orgRelationships = await this.buildOrganizationalGraph(accountId);
    
    await this.storeRelationships([
      ...communicationPatterns,
      ...projectRelationships,
      ...orgRelationships
    ]);
  }

  private async analyzeCommunicationPatterns(accountId: number): Promise<Relationship[]> {
    // Find who communicates with whom and how frequently
    const query = `
      SELECT 
        sender_email,
        all_recipients,
        COUNT(*) as interaction_count,
        MAX(date_sent) as last_interaction
      FROM email_messages 
      WHERE account_id = $1 AND date_sent > NOW() - INTERVAL '6 months'
      GROUP BY sender_email, all_recipients
      HAVING COUNT(*) > 3
    `;
    
    const results = await db.query(query, [accountId]);
    
    return results.map(row => ({
      type: 'communicates_with',
      strength: Math.log(row.interaction_count),
      metadata: {
        frequency: row.interaction_count,
        lastInteraction: row.last_interaction
      }
    }));
  }
}
```

### Graph RAG Implementation

```typescript
// lib/graph-rag.ts
export class GraphRAG {
  private accountId: number;
  private vectorStore: VectorStore;
  private knowledgeGraph: KnowledgeGraph;
  
  async query(question: string, accountId: number): Promise<RAGResponse> {
    // 1. Extract entities from the question
    const questionEntities = await this.extractEntitiesFromText(question);
    
    // 2. Find relevant subgraph around those entities
    const relevantSubgraph = await this.findRelevantSubgraph(questionEntities, accountId);
    
    // 3. Retrieve relevant emails using vector similarity search
    const relevantEmails = await this.retrieveRelevantEmails(question, accountId);
    
    // 4. Combine graph context with email content
    const combinedContext = this.combineContexts(relevantSubgraph, relevantEmails);
    
    // 5. Generate response using LLM with the combined context
    const response = await this.generateResponse(question, combinedContext);
    
    return {
      answer: response,
      sources: this.extractSources(combinedContext),
      confidence: this.calculateConfidence(relevantSubgraph, relevantEmails),
      relatedEntities: questionEntities,
      subgraph: relevantSubgraph
    };
  }

  private async findRelevantSubgraph(entities: Entity[], accountId: number): Promise<Subgraph> {
    // Use recursive SQL to find connected entities within 3 degrees
    const subgraphQuery = `
      WITH RECURSIVE entity_expansion AS (
        SELECT id, entity_name, entity_type, 1 as depth
        FROM knowledge_entities 
        WHERE account_id = $1 AND id = ANY($2)
        
        UNION ALL
        
        SELECT ke.id, ke.entity_name, ke.entity_type, ee.depth + 1
        FROM knowledge_entities ke
        JOIN entity_relationships er ON (ke.id = er.source_entity_id OR ke.id = er.target_entity_id)
        JOIN entity_expansion ee ON (
          (er.source_entity_id = ee.id AND ke.id = er.target_entity_id) OR
          (er.target_entity_id = ee.id AND ke.id = er.source_entity_id)
        )
        WHERE ee.depth < 3 AND ke.account_id = $1
      )
      SELECT DISTINCT * FROM entity_expansion;
    `;
    
    const entityIds = entities.map(e => e.id);
    const subgraphNodes = await db.query(subgraphQuery, [accountId, entityIds]);
    
    // Get relationships between these entities
    const relationships = await this.getRelationshipsBetweenEntities(
      subgraphNodes.map(n => n.id),
      accountId
    );
    
    return {
      nodes: subgraphNodes,
      edges: relationships
    };
  }

  private async retrieveRelevantEmails(question: string, accountId: number): Promise<EmailMessage[]> {
    // Use full-text search to find relevant emails
    const searchQuery = `
      SELECT em.*, et.subject as thread_subject
      FROM email_messages em
      JOIN email_threads et ON em.thread_id = et.id
      WHERE em.account_id = $1 
      AND (
        to_tsvector('english', em.body_preview) @@ plainto_tsquery('english', $2)
        OR to_tsvector('english', em.subject) @@ plainto_tsquery('english', $2)
        OR to_tsvector('english', et.subject) @@ plainto_tsquery('english', $2)
      )
      ORDER BY ts_rank(to_tsvector('english', em.body_preview), plainto_tsquery('english', $2)) DESC
      LIMIT 10
    `;
    
    return await db.query(searchQuery, [accountId, question]);
  }
}
```

### Dashboard Integration

```typescript
// components/KnowledgeGraphViewer.tsx
export function KnowledgeGraphViewer({ emailId }: { emailId: string }) {
  const [graphData, setGraphData] = useState(null);
  const [selectedEntity, setSelectedEntity] = useState(null);
  
  useEffect(() => {
    loadEmailKnowledgeGraph(emailId).then(setGraphData);
  }, [emailId]);

  return (
    <div className="knowledge-graph-container">
      <div className="graph-visualization">
        <NetworkGraph 
          data={graphData}
          onNodeClick={setSelectedEntity}
          layout="force-directed"
          width={800}
          height={600}
        />
      </div>
      
      <div className="graph-sidebar">
        {selectedEntity && (
          <EntityDetails entity={selectedEntity} />
        )}
        
        <GraphRAGChat emailContext={emailId} />
      </div>
    </div>
  );
}

// components/GraphRAGChat.tsx
export function GraphRAGChat({ emailContext }: { emailContext: string }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  
  const handleQuery = async (question: string) => {
    const response = await fetch('/api/graph-rag/query', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, context: emailContext })
    });
    
    const result = await response.json();
    
    setMessages(prev => [...prev, 
      { type: 'user', content: question },
      { 
        type: 'assistant', 
        content: result.answer, 
        sources: result.sources,
        entities: result.relatedEntities,
        subgraph: result.subgraph
      }
    ]);
  };

  return (
    <div className="graph-rag-chat">
      <div className="messages">
        {messages.map((msg, idx) => (
          <Message key={idx} message={msg} />
        ))}
      </div>
      
      <ChatInput 
        value={input}
        onChange={setInput}
        onSubmit={handleQuery}
        placeholder="Ask about this email's context..."
      />
    </div>
  );
}

// API route for Graph RAG
// app/api/graph-rag/query/route.ts
export async function POST(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { question, context } = await request.json();
  
  // Get user's account
  const account = await db.select().from(emailAccounts)
    .where(eq(emailAccounts.clerkUserId, userId));
  
  if (account.length === 0) {
    return NextResponse.json({ error: "No email account found" }, { status: 404 });
  }
  
  // Query the knowledge graph for this user only
  const graphRAG = new GraphRAG();
  const result = await graphRAG.query(question, account[0].id);
  
  return NextResponse.json(result);
}
```

---

## 📈 Scaling to 1000+ Users

### Database Sharding Strategy

```typescript
// Multiple database shards for horizontal scaling
const getShardForUser = (clerkUserId: string): string => {
  const hash = crypto.createHash('md5').update(clerkUserId).digest('hex');
  const shardNumber = parseInt(hash.substring(0, 4), 16) % 10; // 10 shards
  return `shard_${shardNumber}`;
};

// Multiple database connections
const databases = {
  shard_0: drizzle(createPool(process.env.DATABASE_SHARD_0_URL)),
  shard_1: drizzle(createPool(process.env.DATABASE_SHARD_1_URL)),
  // ... up to shard_9
};

// Route database queries to correct shard
const getUserDatabase = (clerkUserId: string) => {
  const shard = getShardForUser(clerkUserId);
  return databases[shard];
};
```

### Gmail API Quota Distribution

```typescript
// Multiple Google Cloud Projects for API quota distribution
const apiProjects = [
  'mailshift-prod-1',  // 1B quota units/day
  'mailshift-prod-2',  // 1B quota units/day  
  'mailshift-prod-3',  // 1B quota units/day
  // Total: 3B quota units/day = supports ~3000 active users
];

// Distribute users across projects
const getApiProjectForUser = (clerkUserId: string): string => {
  const hash = crypto.createHash('md5').update(clerkUserId).digest('hex');
  const projectIndex = parseInt(hash.substring(0, 2), 16) % apiProjects.length;
  return apiProjects[projectIndex];
};

// Rate limiting per project
const rateLimiters = new Map();
apiProjects.forEach(project => {
  rateLimiters.set(project, new RateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 250 // Gmail allows 250 quota units per minute per project
  }));
});
```

### Distributed Pub/Sub Architecture

```typescript
// Multiple Pub/Sub topics for load distribution
const pubsubTopics = [
  'gmail-notifications-1',
  'gmail-notifications-2', 
  'gmail-notifications-3',
  'gmail-notifications-4',
  'gmail-notifications-5'
];

// Distribute users across topics
const getTopicForUser = (clerkUserId: string): string => {
  const hash = crypto.createHash('md5').update(clerkUserId).digest('hex');
  const topicIndex = parseInt(hash.substring(4, 6), 16) % pubsubTopics.length;
  return pubsubTopics[topicIndex];
};

// Multiple webhook endpoints with load balancing
const webhookEndpoints = [
  'https://mailshift.com/api/webhook-1',
  'https://mailshift.com/api/webhook-2',
  'https://mailshift.com/api/webhook-3', 
  'https://mailshift.com/api/webhook-4',
  'https://mailshift.com/api/webhook-5'
];
```

### Background Job Queue System

```typescript
// Use Redis + Bull/BullMQ for job processing
import Bull from 'bull';

const syncQueue = new Bull('email sync', {
  redis: { 
    host: process.env.REDIS_HOST, 
    port: 6379,
    maxRetriesPerRequest: 3
  },
  settings: {
    stalledInterval: 30000,
    maxStalledCount: 1
  }
});

// Add jobs to queue instead of processing immediately
await syncQueue.add('incremental-sync', {
  userId: clerkUserId,
  historyId: newHistoryId,
  priority: 'high'
}, {
  attempts: 3,
  backoff: 'exponential',
  delay: 2000
});

// Process jobs across multiple workers
syncQueue.process('incremental-sync', 10, async (job) => {
  const { userId, historyId } = job.data;
  const syncEngine = await EmailSyncEngine.createForUser(userId);
  await syncEngine.performIncrementalSync(historyId);
});

// Entity extraction jobs
const entityQueue = new Bull('entity extraction', { redis: redisConfig });

entityQueue.process('extract-entities', 5, async (job) => {
  const { messageId, accountId } = job.data;
  const extractor = new KnowledgeExtractor();
  await extractor.extractEntitiesFromMessage(messageId, accountId);
});
```

### Redis Caching Layer

```typescript
// Cache frequently accessed data
import Redis from 'ioredis';

const redis = new Redis.Cluster([
  { host: 'redis-1.com', port: 6379 },
  { host: 'redis-2.com', port: 6379 },
  { host: 'redis-3.com', port: 6379 }
]);

// Cache user's recent threads
const getCachedThreads = async (userId: string) => {
  const cacheKey = `threads:${userId}`;
  const cached = await redis.get(cacheKey);
  
  if (cached) {
    return JSON.parse(cached);
  }
  
  // Fetch from database and cache for 5 minutes
  const threads = await fetchThreadsFromDB(userId);
  await redis.setex(cacheKey, 300, JSON.stringify(threads));
  return threads;
};

// Cache knowledge graph entities
const getCachedEntities = async (userId: string, entityType?: string) => {
  const cacheKey = `entities:${userId}:${entityType || 'all'}`;
  const cached = await redis.get(cacheKey);
  
  if (cached) {
    return JSON.parse(cached);
  }
  
  const entities = await fetchEntitiesFromDB(userId, entityType);
  await redis.setex(cacheKey, 600, JSON.stringify(entities)); // 10 minutes
  return entities;
};
```

---

## 🎯 Scaling Performance Targets

### Performance Metrics by User Count

| Users | API Projects | DB Shards | Pub/Sub Topics | Monthly Cost | API Response Time | Sync Time |
|-------|-------------|-----------|----------------|--------------|-------------------|-----------|
| 100   | 1           | 1         | 1              | ~$200        | <50ms            | <30s      |
| 1,000 | 3           | 3         | 3              | ~$2,000      | <100ms           | <60s      |
| 10,000| 10          | 10        | 10             | ~$15,000     | <100ms           | <90s      |
| 50,000| 25          | 25        | 25             | ~$60,000     | <150ms           | <120s     |

### Infrastructure Requirements

#### Kubernetes Deployment for Auto-Scaling

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: mailshift-api
spec:
  replicas: 10  # Auto-scale based on CPU/memory
  selector:
    matchLabels:
      app: mailshift-api
  template:
    spec:
      containers:
      - name: api
        image: mailshift/api:latest
        resources:
          requests:
            cpu: 500m
            memory: 1Gi
          limits:
            cpu: 2000m
            memory: 4Gi
        env:
        - name: DATABASE_SHARD
          valueFrom:
            fieldRef:
              fieldPath: metadata.name
        - name: REDIS_URL
          valueFrom:
            secretKeyRef:
              name: redis-secret
              key: url
```

#### Database Connection Pooling

```typescript
// Optimized connection pooling for each shard
const createDatabasePool = (url: string) => {
  return new Pool({
    connectionString: url,
    max: 20,                    // Maximum pool size
    min: 5,                     // Minimum pool size
    idleTimeoutMillis: 30000,   // Close idle connections after 30s
    connectionTimeoutMillis: 2000,
    acquireTimeoutMillis: 30000,
    ssl: { rejectUnauthorized: false }
  });
};
```

---

## 🚀 Implementation Roadmap

### Phase 1: Core Storage Foundation (Days 1-2)

- [ ] Implement database schema with proper indexes
- [ ] Create EmailSyncEngine with Clerk integration  
- [ ] Modify existing API routes to read from database
- [ ] Implement basic Gmail sync (full + incremental)
- [ ] Add user isolation and multi-tenant support

### Phase 2: Real-Time Sync (Days 3-4)

- [ ] Set up Google Cloud Pub/Sub topics
- [ ] Implement Gmail Watch API subscription
- [ ] Create webhook endpoints for notifications
- [ ] Implement History API incremental sync
- [ ] Add background job processing with queues

### Phase 3: Knowledge Graph (Week 1)

- [ ] Implement entity extraction from email content
- [ ] Build relationship analysis algorithms
- [ ] Create knowledge graph storage and queries
- [ ] Add entity linking to emails
- [ ] Implement graph visualization components

### Phase 4: Graph RAG (Week 2)  

- [ ] Set up vector search (pgvector or external)
- [ ] Implement subgraph retrieval algorithms
- [ ] Create RAG pipeline with LLM integration
- [ ] Build Graph RAG chat interface
- [ ] Add contextual AI responses with source attribution

### Phase 5: Enterprise Scaling (Ongoing)

- [ ] Implement database sharding strategy
- [ ] Set up multiple Google Cloud API projects
- [ ] Create distributed Pub/Sub architecture
- [ ] Add Redis caching layer
- [ ] Implement horizontal scaling with Kubernetes
- [ ] Add comprehensive monitoring and alerting

### Phase 6: Advanced Features (Month 2)

- [ ] Advanced email analytics and insights
- [ ] Predictive email processing
- [ ] Smart email categorization and filtering
- [ ] Advanced Graph RAG features (multi-hop reasoning)
- [ ] Email workflow automation based on knowledge graph

---

## 🔧 Key Implementation Files

### Core Files to Create/Modify

```
lib/
├── email-sync-engine.ts          # Core sync logic with Clerk integration
├── knowledge-extractor.ts        # Entity extraction and relationship building
├── graph-rag.ts                  # Graph RAG implementation
├── gmail-client.ts               # Gmail API wrapper with rate limiting
└── database-utils.ts             # Database utilities and connection management

app/api/
├── sync/route.ts                 # Manual sync trigger
├── emails/route.ts               # Get emails from database (not Gmail)
├── gmail-webhook/route.ts        # Handle Pub/Sub notifications
├── graph-rag/
│   ├── query/route.ts           # Graph RAG query endpoint
│   └── entities/route.ts        # Knowledge graph entities API
└── admin/
    ├── sync-status/route.ts     # Admin sync monitoring
    └── usage-stats/route.ts     # User usage analytics

components/
├── KnowledgeGraphViewer.tsx     # Interactive graph visualization
├── GraphRAGChat.tsx             # AI chat interface
├── EmailEntityLinks.tsx         # Show entities in email context
└── SyncStatusIndicator.tsx      # Real-time sync status

database/
├── schema.ts                    # Updated schema with all tables
└── migrations/                  # Database migration files
```

### Environment Variables Required

```env
# Database (Supabase)
DATABASE_URL=postgresql://...
DATABASE_SHARD_0_URL=postgresql://...
DATABASE_SHARD_1_URL=postgresql://...

# Redis Cache
REDIS_URL=redis://...

# Google Cloud (multiple projects for scaling)
GOOGLE_CLOUD_PROJECT_1=mailshift-prod-1
GOOGLE_CLOUD_PROJECT_2=mailshift-prod-2
GOOGLE_CLOUD_PROJECT_3=mailshift-prod-3

# Pub/Sub Topics
PUBSUB_TOPIC_1=gmail-notifications-1
PUBSUB_TOPIC_2=gmail-notifications-2

# Clerk
CLERK_SECRET_KEY=...
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=...

# AI/ML Services
OPENAI_API_KEY=...              # For entity extraction and Graph RAG
PINECONE_API_KEY=...            # For vector search (if not using pgvector)
```

---

## 📊 Success Metrics and Monitoring

### Performance KPIs

- **API Response Time**: <100ms for cached data
- **Real-time Updates**: <5 seconds from Gmail to UI
- **Sync Completion Time**: <2 minutes for incremental sync
- **Database Query Performance**: <50ms average
- **Cache Hit Rate**: >90% for frequently accessed data
- **System Uptime**: 99.9% availability

### User Experience Metrics  

- **Email Load Time**: <200ms first paint
- **Search Response Time**: <500ms for full-text search
- **Knowledge Graph Load**: <1s for visualization
- **Graph RAG Response**: <3s for AI-generated answers
- **Offline Capability**: 100% read access without internet

### Scalability Metrics

- **Concurrent Users**: Support 1000+ active users
- **API Quota Usage**: <80% of available Gmail API limits
- **Database Performance**: Handle 10M+ emails per shard
- **Memory Usage**: <2GB per API instance
- **Storage Growth**: <100MB per user per month

### Business Metrics

- **User Adoption**: % of users who complete initial sync
- **Feature Usage**: Graph RAG query frequency
- **Performance Satisfaction**: User-reported response times
- **Cost Per User**: Total infrastructure cost / active users
- **Retention Rate**: % of users active after 30 days

---

This comprehensive architecture provides a scalable, performant foundation for building a Gmail client with advanced AI capabilities. The design prioritizes user isolation, real-time synchronization, and horizontal scalability while maintaining sub-second response times for the user experience.
