# Email Storage & Caching Architecture

## Efficient Gmail Integration Without API Overwhelm

### 🎯 **Core Philosophy**

This architecture follows a **Database-First, Push-Driven, Multi-Layer Caching** approach that minimizes Gmail API calls while providing real-time email access. The system is designed to scale efficiently while respecting API rate limits and providing instant user experiences.

---

## 🏗️ **Architecture Overview**

### **1. Multi-Tier Storage Strategy**

#### **Tier 1: Local Database (Primary Storage)**

- **Purpose**: Store email metadata and thread information locally
- **Technology**: Distributed SQLite databases with intelligent sharding
- **Data Stored**: Thread IDs, sender information, subjects, timestamps, labels
- **Benefits**: Instant queries, offline capability, reduced API dependency

#### **Tier 2: Cloudflare KV Storage (State Management)**

- **Purpose**: Manage sync state, cache control, and temporary data
- **Use Cases**:
  - Gmail history tracking
  - Sync cooldowns and rate limiting
  - Scheduled email management
  - Snoozed email tracking
  - Connection status and labels

#### **Tier 3: Client-Side Cache (UI Optimization)**

- **Purpose**: Immediate UI responsiveness
- **Technology**: IndexedDB with 24-hour TTL
- **Strategy**: Cache only 3 pages (60 threads) to prevent memory bloat
- **Benefits**: Instant page loads, offline browsing capability

---

## 🔄 **Real-Time Synchronization Strategy**

### **Push-Based Updates (Not Polling)**

#### **Gmail Watch API Integration**

- **Mechanism**: Subscribe to Gmail push notifications via Google Cloud Pub/Sub
- **Scope**: Monitor specific folders (INBOX, SENT, etc.)
- **Benefit**: Instant notification of new emails without constant API polling
- **Efficiency**: Reduces API calls by 95% compared to polling approaches

#### **History API Incremental Sync**

- **Concept**: Track Gmail's `historyId` to sync only changes since last update
- **Process**:
  1. Store last known `historyId` in KV storage
  2. When push notification arrives, fetch history from that point
  3. Process only changed threads, not entire mailbox
- **Efficiency**: Syncs only deltas, not full email corpus

---

## ⚡ **Intelligent Caching Layers**

### **Database Query Optimization**

#### **Smart Query Routing**

- **Search Queries**: Always route to Gmail API for real-time results
- **Folder Browsing**: Route to local database first, fallback to API
- **Thread Details**: Check local cache, fetch from API if missing

#### **Sharded Database Architecture**

- **Concept**: Distribute email data across multiple SQLite instances
- **Shard Selection**: Automatic load balancing based on database size
- **Size Limits**: 8GB per shard to maintain performance
- **Benefits**: Horizontal scaling, parallel query processing

### **Cache Invalidation Strategy**

#### **Time-Based Expiration**

- **Client Cache**: 24-hour TTL with automatic cleanup
- **State Cache**: Variable TTL based on data type
- **Thread Cache**: Invalidated on email actions (read, delete, label changes)

#### **Event-Driven Invalidation**

- **Trigger Events**: New emails, label changes, user actions
- **Scope**: Invalidate only affected data, not entire cache
- **Propagation**: Real-time cache updates across all connected clients

---

## 🛡️ **Rate Limiting & Error Handling**

### **Intelligent Rate Limit Management**

#### **Detection Mechanisms**

- **HTTP Status Codes**: Monitor 429 (Too Many Requests) and 403 responses
- **Error Reasons**: Parse Gmail-specific error reasons (userRateLimitExceeded, quotaExceeded)
- **Predictive Throttling**: Slow down requests before hitting limits

#### **Retry Strategy**

- **Exponential Backoff**: Start with 60-second delays, increase exponentially
- **Maximum Attempts**: Limit to 10 retries to prevent infinite loops
- **Error Classification**: Differentiate between rate limits and other errors
- **Graceful Degradation**: Serve cached data when API is unavailable

### **Cooldown Mechanisms**

- **Resync Cooldowns**: 30-second minimum between forced resyncs
- **Connection-Specific**: Per-user rate limiting to prevent cross-user impact
- **Adaptive Timing**: Adjust cooldowns based on API response patterns

---

## 🔧 **Background Processing Architecture**

### **Asynchronous Workflow Management**

#### **Durable Objects for State Management**

- **Purpose**: Maintain consistent state across distributed workers
- **Use Cases**: Sync coordination, connection management, workflow orchestration
- **Benefits**: Fault tolerance, automatic recovery, consistent state

#### **Workflow Orchestration**

- **Batch Processing**: Process emails in configurable batches (5-20 threads)
- **Parallel Execution**: Concurrent processing with controlled concurrency limits
- **Error Isolation**: Failed threads don't impact successful processing
- **Progress Tracking**: Real-time sync status updates to users

### **Queue-Based Processing**

- **Email Sending**: Queue outbound emails for delivery scheduling
- **Sync Operations**: Queue sync tasks to prevent overwhelming Gmail API
- **Priority Handling**: Prioritize user-initiated actions over background sync

---

## 📊 **Data Storage Schema**

### **Thread Metadata Storage**

- **Core Fields**: Thread ID, latest sender, receive timestamp, subject
- **Label Relationships**: Many-to-many relationship between threads and labels
- **Provider Abstraction**: Support multiple email providers with unified schema

### **State Tracking**

- **Sync States**: Track which folders are currently syncing
- **History Tracking**: Maintain Gmail history IDs for incremental sync
- **Connection Status**: Monitor OAuth token validity and refresh schedules

---

## 🎛️ **Configuration Management**

### **Tunable Parameters**

- **Sync Batch Size**: Configurable thread count per sync operation
- **Cache Duration**: Adjustable TTL for different cache layers
- **Retry Limits**: Configurable maximum retry attempts
- **Cooldown Periods**: Adjustable waiting periods between operations

### **Environment-Specific Settings**

- **Development**: More aggressive syncing for testing
- **Production**: Conservative limits to ensure stability
- **Load Testing**: Configurable concurrency for performance testing

---

## 🔒 **Security & Privacy Considerations**

### **Data Minimization**

- **Metadata Only**: Store only essential email metadata, not full content
- **Encrypted Storage**: Sensitive data encrypted at rest
- **Access Control**: Connection-specific data isolation

### **OAuth Token Management**

- **Automatic Refresh**: Proactive token renewal before expiration
- **Secure Storage**: Tokens stored in encrypted environment variables
- **Scope Limitation**: Request minimal required Gmail permissions

---

## 📈 **Performance Optimizations**

### **Lazy Loading Strategies**

- **Progressive Enhancement**: Load essential data first, details on demand
- **Pagination**: Load emails in chunks to prevent memory bloat
- **Selective Sync**: Sync only actively viewed folders

### **Memory Management**

- **Cache Size Limits**: Prevent unbounded cache growth
- **Garbage Collection**: Automatic cleanup of stale data
- **Connection Pooling**: Reuse database connections efficiently

---

## 🚀 **Scalability Patterns**

### **Horizontal Scaling**

- **Stateless Workers**: Design workers to be horizontally scalable
- **Database Sharding**: Automatic data distribution across shards
- **Load Distribution**: Balance sync operations across multiple workers

### **Vertical Scaling**

- **Resource Optimization**: Efficient memory and CPU usage
- **Connection Limits**: Respect database connection limits
- **Batch Optimization**: Process multiple operations in single transactions

---

## 🎯 **Key Success Metrics**

### **API Efficiency**

- **Call Reduction**: 95% fewer API calls compared to polling approaches
- **Response Time**: Sub-100ms response for cached data
- **Rate Limit Compliance**: Zero rate limit violations in production

### **User Experience**

- **Instant Loading**: Immediate display of cached email lists
- **Real-Time Updates**: New emails appear within seconds
- **Offline Capability**: Basic functionality during network issues

---

## 🔄 **Implementation Strategy**

### **Phase 1: Core Infrastructure**

1. Set up distributed database with sharding
2. Implement basic caching layers
3. Create Gmail API integration with rate limiting

### **Phase 2: Real-Time Features**

1. Implement Gmail Watch API integration
2. Set up push notification handling
3. Create incremental sync using History API

### **Phase 3: Optimization**

1. Add intelligent caching strategies
2. Implement background processing workflows
3. Optimize for scale and performance

### **Phase 4: Advanced Features**

1. Add predictive prefetching
2. Implement advanced error recovery
3. Create comprehensive monitoring and alerting

---

## 💡 **Best Practices for Implementation**

### **Development Guidelines**

- **API First**: Always check cache before making API calls
- **Error Handling**: Implement comprehensive error recovery
- **Monitoring**: Track API usage, cache hit rates, and performance metrics
- **Testing**: Use sandbox environments for Gmail API testing

### **Operational Excellence**

- **Gradual Rollout**: Implement features incrementally with feature flags
- **A/B Testing**: Test cache strategies with subset of users
- **Performance Monitoring**: Continuous monitoring of API usage and response times
- **Alerting**: Set up alerts for rate limit approaching and system errors

---

This architecture provides a robust, scalable foundation for email management that respects API limits while delivering exceptional user experience through intelligent caching and real-time synchronization.
