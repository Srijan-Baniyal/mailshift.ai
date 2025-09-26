import { pgTable, serial, text, timestamp, jsonb, integer, real } from "drizzle-orm/pg-core";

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
