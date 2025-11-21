import { pgTable, serial, text, timestamp, jsonb, integer, real, boolean, varchar } from "drizzle-orm/pg-core";

export const blogs = pgTable("blogs", {
  id: serial("id").primaryKey(),
  heading: text("heading").notNull(),
  excerpt: text("excerpt"),
  date: timestamp("date", { withTimezone: true }).defaultNow().notNull(),
  headerImage: text("header_image"),
  body: text("body").notNull(),
  author: text("author").notNull(),
  authorImage: text("author_image"),
});

// Email accounts table - stores user's Gmail account info
export const emailAccounts = pgTable("email_accounts", {
  id: serial("id").primaryKey(),
  clerkUserId: text("clerk_user_id").notNull(),
  emailAddress: text("email_address").notNull(),
  displayName: text("display_name"),
  provider: text("provider").default("gmail"),
  
  // OAuth tokens (encrypted)
  accessTokenEncrypted: text("access_token_encrypted"),
  refreshTokenEncrypted: text("refresh_token_encrypted"),
  tokenExpiresAt: timestamp("token_expires_at"),
  
  // Sync state
  lastHistoryId: text("last_history_id"),
  lastFullSyncAt: timestamp("last_full_sync_at"),
  lastIncrementalSyncAt: timestamp("last_incremental_sync_at"),
  syncStatus: text("sync_status").default("pending"), // pending, syncing, completed, error
  syncErrorMessage: text("sync_error_message"),
  
  // Statistics
  totalThreads: integer("total_threads").default(0),
  totalMessages: integer("total_messages").default(0),
  storageUsedMb: real("storage_used_mb").default(0),
  
  // Timestamps
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  lastActiveAt: timestamp("last_active_at").defaultNow().notNull(),
});

// Email threads table - stores thread-level information
export const emailThreads = pgTable("email_threads", {
  id: serial("id").primaryKey(),
  accountId: integer("account_id").references(() => emailAccounts.id, { onDelete: "cascade" }).notNull(),
  
  // Gmail identifiers
  gmailThreadId: text("gmail_thread_id").notNull(),
  
  // Thread metadata
  subject: text("subject"),
  cleanSubject: text("clean_subject"), // Cleaned for grouping (remove Re:, Fwd:)
  snippet: text("snippet"),
  
  // Message counts and status
  messageCount: integer("message_count").default(1),
  unreadCount: integer("unread_count").default(0),
  hasAttachments: boolean("has_attachments").default(false),
  isImportant: boolean("is_important").default(false),
  
  // Timing information
  firstMessageDate: timestamp("first_message_date"),
  lastMessageDate: timestamp("last_message_date"),
  lastMessageInternalDate: text("last_message_internal_date"),
  
  // Participants (optimized for search)
  participantEmails: jsonb("participant_emails"), // Array of email addresses
  participantNames: jsonb("participant_names"), // Array of display names
  participantCount: integer("participant_count").default(1),
  
  // Latest message info (denormalized for performance)
  latestSenderEmail: text("latest_sender_email"),
  latestSenderName: text("latest_sender_name"),
  
  // Labels and categories
  gmailLabels: jsonb("gmail_labels"), // Array of Gmail label IDs
  customLabels: jsonb("custom_labels"), // User-defined labels
  
  // AI-extracted metadata
  extractedTopics: jsonb("extracted_topics"), // AI-detected topics
  extractedEntities: jsonb("extracted_entities"), // AI-detected entities
  sentimentScore: real("sentiment_score"), // Overall thread sentiment
  priorityScore: real("priority_score"), // AI-calculated priority
  
  // Timestamps
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// Email messages table - stores individual message details
export const emailMessages = pgTable("email_messages", {
  id: serial("id").primaryKey(),
  accountId: integer("account_id").references(() => emailAccounts.id, { onDelete: "cascade" }).notNull(),
  threadId: integer("thread_id").references(() => emailThreads.id, { onDelete: "cascade" }).notNull(),
  
  // Gmail identifiers
  gmailMessageId: text("gmail_message_id").notNull(),
  gmailThreadId: text("gmail_thread_id").notNull(),
  
  // Message metadata
  subject: text("subject"),
  snippet: text("snippet"),
  
  // Sender information
  senderEmail: text("sender_email"),
  senderName: text("sender_name"),
  
  // Recipients (structured for efficient queries)
  toRecipients: jsonb("to_recipients"), // [{email, name}]
  ccRecipients: jsonb("cc_recipients"), // [{email, name}]
  bccRecipients: jsonb("bcc_recipients"), // [{email, name}]
  allRecipients: jsonb("all_recipients"), // Flattened for search
  
  // Timing
  dateSent: timestamp("date_sent"),
  dateReceived: timestamp("date_received").defaultNow(),
  internalDate: text("internal_date"),
  
  // Content preview (for search without full content)
  bodyPreview: text("body_preview"), // First 1000 characters
  bodyWordCount: integer("body_word_count"),
  
  // Attachments
  hasAttachments: boolean("has_attachments").default(false),
  attachmentCount: integer("attachment_count").default(0),
  attachmentInfo: jsonb("attachment_info"), // [{filename, size, type, id}]
  totalAttachmentSize: integer("total_attachment_size").default(0),
  
  // Labels and status
  gmailLabels: jsonb("gmail_labels"),
  isUnread: boolean("is_unread").default(false),
  isImportant: boolean("is_important").default(false),
  isStarred: boolean("is_starred").default(false),
  
  // AI processing results
  extractedEntities: jsonb("extracted_entities"),
  extractedTopics: jsonb("extracted_topics"),
  sentimentScore: real("sentiment_score"),
  languageDetected: varchar("language_detected", { length: 10 }),
  
  // Performance optimization
  messageSize: integer("message_size"), // Size in bytes
  processingStatus: text("processing_status").default("pending"), // pending, processed, failed
  
  // Vector embeddings for semantic search (Phase 4: Graph RAG)
  // Note: Drizzle doesn't support vector type directly, but column exists in DB
  // embedding: 'vector(1536)' - stored as custom type
  embeddingModel: varchar("embedding_model", { length: 100 }),
  embeddingGeneratedAt: timestamp("embedding_generated_at"),
  
  // Timestamps
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// Email content table - stores full email content separately for performance
export const emailContent = pgTable("email_content", {
  id: serial("id").primaryKey(),
  messageId: integer("message_id").references(() => emailMessages.id, { onDelete: "cascade" }).notNull(),
  
  // Full content
  htmlContent: text("html_content"),
  textContent: text("text_content"),
  rawHeaders: jsonb("raw_headers"),
  
  // Content metadata
  contentSize: integer("content_size"),
  contentHash: varchar("content_hash", { length: 64 }), // For deduplication
  
  // Timestamps
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// Sync jobs table - tracks background sync operations
export const syncJobs = pgTable("sync_jobs", {
  id: serial("id").primaryKey(),
  accountId: integer("account_id").references(() => emailAccounts.id, { onDelete: "cascade" }).notNull(),
  
  // Job details
  jobType: text("job_type"), // full_sync, incremental_sync, entity_extraction
  status: text("status").default("pending"), // pending, running, completed, failed
  priority: integer("priority").default(5), // 1-10, lower = higher priority
  
  // Progress tracking
  totalItems: integer("total_items").default(0),
  processedItems: integer("processed_items").default(0),
  failedItems: integer("failed_items").default(0),
  
  // Timing
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  estimatedCompletionAt: timestamp("estimated_completion_at"),
  
  // Error handling
  errorMessage: text("error_message"),
  retryCount: integer("retry_count").default(0),
  maxRetries: integer("max_retries").default(3),
  
  // Job-specific data
  jobData: jsonb("job_data"), // Configuration and parameters
  
  // Timestamps
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// Keep the existing gmailStats table for backward compatibility
export const gmailStats = pgTable("gmail_stats", {
  id: serial("id").primaryKey(),
  clerkUserId: text("clerk_user_id").notNull().unique(),
  
  // Inbox stats
  inboxTotalMessages: integer("inbox_total_messages").notNull().default(0),
  inboxTotalThreads: integer("inbox_total_threads").notNull().default(0),
  inboxUnreadMessages: integer("inbox_unread_messages").notNull().default(0),
  inboxUnreadThreads: integer("inbox_unread_threads").notNull().default(0),
  inboxReadMessages: integer("inbox_read_messages").notNull().default(0),
  inboxReadThreads: integer("inbox_read_threads").notNull().default(0),
  inboxUnreadPercentage: real("inbox_unread_percentage").notNull().default(0),
  inboxReadPercentage: real("inbox_read_percentage").notNull().default(0),
  
  // Label info
  inboxLabelInfo: jsonb("inbox_label_info"),
  
  // Other labels stats
  otherLabels: jsonb("other_labels"),
  
  // Profile info
  profileEmailAddress: text("profile_email_address"),
  profileMessagesTotal: integer("profile_messages_total"),
  profileThreadsTotal: integer("profile_threads_total"),
  profileHistoryId: text("profile_history_id"),
  
  // Timestamps
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  lastFetchedAt: timestamp("last_fetched_at", { withTimezone: true }).notNull(),
});
