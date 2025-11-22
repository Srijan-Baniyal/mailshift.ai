import { db } from "@/database/client";
import { 
  emailAccounts, 
  emailThreads, 
  emailMessages, 
  emailContent, 
  syncJobs 
} from "@/database/schema";
import { eq, and, desc, sql } from "drizzle-orm";
import { auth } from "@clerk/nextjs/server";
import { gmailApi } from "./server-api-client";
import { extractEmailBody, extractHeaders, extractAttachments } from "./EmailUtils";
import crypto from "crypto";

export interface SyncResult {
  success: boolean;
  threadsProcessed: number;
  messagesProcessed: number;
  errors: string[];
  duration: number;
}

export interface EmailAccount {
  id: number;
  clerkUserId: string;
  emailAddress: string;
  lastHistoryId?: string | null;
  syncStatus: string;
  lastIncrementalSyncAt?: Date | null;
  lastFullSyncAt?: Date | null;
  totalThreads?: number | null;
  totalMessages?: number | null;
  storageUsedMb?: number | null;
}

export class EmailSyncEngine {
  private accountId: number;
  private clerkUserId: string;
  private account: EmailAccount | null = null;

  constructor(accountId: number, clerkUserId: string) {
    this.accountId = accountId;
    this.clerkUserId = clerkUserId;
  }

  /**
   * Create EmailSyncEngine for the current authenticated user
   * Auto-creates email account if it doesn't exist
   */
  static async createForCurrentUser(): Promise<EmailSyncEngine> {
    const { userId } = await auth();
    if (!userId) {
      throw new Error("Not authenticated");
    }

    // Get or create email account linked to Clerk user
    let account = await db.select().from(emailAccounts)
      .where(eq(emailAccounts.clerkUserId, userId))
      .limit(1);

    if (account.length === 0) {
      // Create new account - get email from Clerk
      const { clerkClient } = await import('@clerk/nextjs/server');
      const client = await clerkClient();
      const user = await client.users.getUser(userId);
      const primaryEmail = user.emailAddresses.find(e => e.id === user.primaryEmailAddressId);
      
      if (!primaryEmail) {
        throw new Error("No primary email address found");
      }

      console.log(`Creating email account for user ${userId}: ${primaryEmail.emailAddress}`);
      
      const [newAccount] = await db.insert(emailAccounts).values({
        clerkUserId: userId,
        emailAddress: primaryEmail.emailAddress,
        displayName: user.firstName || primaryEmail.emailAddress.split('@')[0],
        provider: "gmail",
        syncStatus: "pending",
      }).returning();
      
      account = [newAccount];
      
      console.log(`Created email account ${newAccount.id} for ${primaryEmail.emailAddress}`);
      
      // Queue initial sync automatically if entity extraction is enabled
      if (process.env.ENABLE_ENTITY_EXTRACTION === 'true') {
        try {
          const { addSyncJob } = await import('@/lib/queue/email-sync-queue');
          await addSyncJob({
            userId,
            accountId: newAccount.id,
            syncType: 'full',
            maxThreads: 500  // Initial sync - moderate amount
          }, 1);  // High priority
          console.log(`Queued initial sync for account ${newAccount.id}`);
        } catch (error) {
          console.error('Failed to queue initial sync:', error);
          // Don't fail account creation
        }
      }
    }

    return new EmailSyncEngine(account[0].id, userId);
  }

  /**
   * Get account information
   */
  async getAccount(): Promise<EmailAccount> {
    if (!this.account) {
      const accounts = await db.select().from(emailAccounts)
        .where(eq(emailAccounts.id, this.accountId))
        .limit(1);
      
      if (accounts.length === 0) {
        throw new Error("Account not found");
      }
      
      this.account = accounts[0] as EmailAccount;
    }
    
    return this.account!;
  }

  /**
   * Perform full sync - gets all threads from Gmail
   */
  async performFullSync(maxThreads = 1000): Promise<SyncResult> {
    const startTime = Date.now();
    const errors: string[] = [];
    let threadsProcessed = 0;
    let messagesProcessed = 0;

    try {
      // Update sync status
      await this.updateSyncStatus("syncing");

      // Create sync job
      const [syncJob] = await db.insert(syncJobs).values({
        accountId: this.accountId,
        jobType: "full_sync",
        status: "running",
        priority: 1,
        totalItems: maxThreads,
        startedAt: new Date(),
        jobData: { maxThreads }
      }).returning();

      // Sync different folders
      const folders = [
        { label: "INBOX", query: "in:inbox" },
        { label: "SENT", query: "in:sent" },
        { label: "DRAFT", query: "in:draft" },
        { label: "TRASH", query: "in:trash" },
        { label: "SPAM", query: "in:spam" }
      ];

      for (const folder of folders) {
        try {
          const result = await this.syncFolder(folder.label, folder.query, Math.floor(maxThreads / folders.length));
          threadsProcessed += result.threadsProcessed;
          messagesProcessed += result.messagesProcessed;
        } catch (error) {
          errors.push(`Failed to sync ${folder.label}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }

      // Update sync job
      await db.update(syncJobs)
        .set({
          status: errors.length > 0 ? "failed" : "completed",
          processedItems: threadsProcessed,
          failedItems: errors.length,
          completedAt: new Date(),
          errorMessage: errors.length > 0 ? errors.join("; ") : null
        })
        .where(eq(syncJobs.id, syncJob.id));

      // Update account sync status
      await this.updateSyncStatus(errors.length > 0 ? "error" : "completed");

      return {
        success: errors.length === 0,
        threadsProcessed,
        messagesProcessed,
        errors,
        duration: Date.now() - startTime
      };

    } catch (error) {
      await this.updateSyncStatus("error", error instanceof Error ? error.message : "Unknown error");
      return {
        success: false,
        threadsProcessed,
        messagesProcessed,
        errors: [error instanceof Error ? error.message : "Unknown error"],
        duration: Date.now() - startTime
      };
    }
  }

  /**
   * Perform incremental sync using Gmail History API
   */
  async performIncrementalSync(historyId?: string): Promise<SyncResult> {
    const startTime = Date.now();
    const errors: string[] = [];
    let threadsProcessed = 0;
    let messagesProcessed = 0;

    try {
      const account = await this.getAccount();
      const lastHistoryId = historyId || account.lastHistoryId;
      
      if (!lastHistoryId) {
        // No previous history ID, perform full sync
        return this.performFullSync(100);
      }

      // Update sync status
      await this.updateSyncStatus("syncing");

      // Create sync job
      const [syncJob] = await db.insert(syncJobs).values({
        accountId: this.accountId,
        jobType: "incremental_sync",
        status: "running",
        priority: 2,
        startedAt: new Date(),
        jobData: { lastHistoryId }
      }).returning();

      // Get history from Gmail
      const historyResponse = await gmailApi.getHistory(lastHistoryId);
      
      if (!historyResponse.history) {
        return {
          success: true,
          threadsProcessed: 0,
          messagesProcessed: 0,
          errors: [],
          duration: Date.now() - startTime
        };
      }

      // Process history changes
      for (const history of historyResponse.history) {
        try {
          if (history.messagesAdded) {
            for (const messageAdded of history.messagesAdded) {
              await this.processNewMessage(messageAdded.message?.id);
              messagesProcessed++;
            }
          }
          
          if (history.messagesDeleted) {
            for (const messageDeleted of history.messagesDeleted) {
              await this.deleteMessage(messageDeleted.message?.id);
            }
          }
          
          if (history.labelsAdded || history.labelsRemoved) {
            await this.updateMessageLabels(history);
          }
        } catch (error) {
          errors.push(`Failed to process history: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }

      // Update account with new history ID
      await db.update(emailAccounts)
        .set({
          lastHistoryId: historyResponse.historyId,
          lastIncrementalSyncAt: new Date(),
          updatedAt: new Date()
        })
        .where(eq(emailAccounts.id, this.accountId));

      // Update sync job
      await db.update(syncJobs)
        .set({
          status: errors.length > 0 ? "failed" : "completed",
          processedItems: messagesProcessed,
          failedItems: errors.length,
          completedAt: new Date(),
          errorMessage: errors.length > 0 ? errors.join("; ") : null
        })
        .where(eq(syncJobs.id, syncJob.id));

      // Update account sync status
      await this.updateSyncStatus(errors.length > 0 ? "error" : "completed");

      return {
        success: errors.length === 0,
        threadsProcessed,
        messagesProcessed,
        errors,
        duration: Date.now() - startTime
      };

    } catch (error) {
      await this.updateSyncStatus("error", error instanceof Error ? error.message : "Unknown error");
      return {
        success: false,
        threadsProcessed,
        messagesProcessed,
        errors: [error instanceof Error ? error.message : "Unknown error"],
        duration: Date.now() - startTime
      };
    }
  }

  /**
   * Sync a specific folder/label
   */
  private async syncFolder(label: string, query: string, maxResults: number): Promise<SyncResult> {
    const startTime = Date.now();
    const errors: string[] = [];
    let threadsProcessed = 0;
    let messagesProcessed = 0;

    try {
      // Get threads from Gmail
      const threadsData = await gmailApi.getMessages(query, maxResults);
      
      if (!threadsData.messages) {
        return {
          success: true,
          threadsProcessed: 0,
          messagesProcessed: 0,
          errors: [],
          duration: Date.now() - startTime
        };
      }

      // Process each thread
      for (const messageRef of threadsData.messages) {
        try {
          const result = await this.processThread(messageRef.threadId);
          threadsProcessed += result.threadsProcessed;
          messagesProcessed += result.messagesProcessed;
        } catch (error) {
          errors.push(`Failed to process thread ${messageRef.threadId}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }

      return {
        success: errors.length === 0,
        threadsProcessed,
        messagesProcessed,
        errors,
        duration: Date.now() - startTime
      };

    } catch (error) {
      return {
        success: false,
        threadsProcessed,
        messagesProcessed,
        errors: [error instanceof Error ? error.message : "Unknown error"],
        duration: Date.now() - startTime
      };
    }
  }

  /**
   * Process a single thread
   */
  private async processThread(threadId: string): Promise<SyncResult> {
    const errors: string[] = [];
    let messagesProcessed = 0;

    try {
      // Get thread data from Gmail
      const threadData = await gmailApi.getThreadMessages(threadId);
      
      if (!threadData.messages || threadData.messages.length === 0) {
        return {
          success: true,
          threadsProcessed: 0,
          messagesProcessed: 0,
          errors: [],
          duration: 0
        };
      }

      // Check if thread already exists
      const existingThread = await db.select().from(emailThreads)
        .where(and(
          eq(emailThreads.accountId, this.accountId),
          eq(emailThreads.gmailThreadId, threadId)
        ))
        .limit(1);

      let threadRecord;
      if (existingThread.length === 0) {
        // Create new thread
        const [newThread] = await db.insert(emailThreads).values({
          accountId: this.accountId,
          gmailThreadId: threadId,
          messageCount: threadData.messages.length,
          unreadCount: threadData.messages.filter((m: any) => m.labelIds?.includes("UNREAD")).length,
          hasAttachments: threadData.messages.some((m: any) => m.payload?.parts?.some((p: any) => p.filename)),
          firstMessageDate: new Date(parseInt(threadData.messages[0].internalDate)),
          lastMessageDate: new Date(parseInt(threadData.messages[threadData.messages.length - 1].internalDate)),
          lastMessageInternalDate: threadData.messages[threadData.messages.length - 1].internalDate,
        }).returning();
        threadRecord = newThread;
      } else {
        threadRecord = existingThread[0];
        // Update existing thread
        await db.update(emailThreads)
          .set({
            messageCount: threadData.messages.length,
            unreadCount: threadData.messages.filter((m: any) => m.labelIds?.includes("UNREAD")).length,
            hasAttachments: threadData.messages.some((m: any) => m.payload?.parts?.some((p: any) => p.filename)),
            lastMessageDate: new Date(parseInt(threadData.messages[threadData.messages.length - 1].internalDate)),
            lastMessageInternalDate: threadData.messages[threadData.messages.length - 1].internalDate,
            updatedAt: new Date()
          })
          .where(eq(emailThreads.id, threadRecord.id));
      }

      // Process each message in the thread
      for (const message of threadData.messages) {
        try {
          await this.processMessage(message, threadRecord.id);
          messagesProcessed++;
        } catch (error) {
          errors.push(`Failed to process message ${message.id}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }

      return {
        success: errors.length === 0,
        threadsProcessed: 1,
        messagesProcessed,
        errors,
        duration: 0
      };

    } catch (error) {
      return {
        success: false,
        threadsProcessed: 0,
        messagesProcessed,
        errors: [error instanceof Error ? error.message : "Unknown error"],
        duration: 0
      };
    }
  }

  /**
   * Process a single message
   */
  private async processMessage(messageData: any, threadId: number): Promise<void> {
    // Check if message already exists
    const existingMessage = await db.select().from(emailMessages)
      .where(and(
        eq(emailMessages.accountId, this.accountId),
        eq(emailMessages.gmailMessageId, messageData.id)
      ))
      .limit(1);

    const headers = messageData.payload?.headers || [];
    const subject = headers.find((h: any) => h.name === "Subject")?.value || "";
    const from = headers.find((h: any) => h.name === "From")?.value || "";
    const to = headers.find((h: any) => h.name === "To")?.value || "";
    const cc = headers.find((h: any) => h.name === "Cc")?.value || "";
    const bcc = headers.find((h: any) => h.name === "Bcc")?.value || "";

    // Extract sender info
    const senderEmail = from.match(/<([^>]+)>/) ? from.match(/<([^>]+)>/)![1] : from;
    const senderName = from.replace(/<[^>]+>/, "").trim().replace(/"/g, "");

    // Parse recipients
    const parseRecipients = (recipients: string) => {
      if (!recipients) return [];
      return recipients.split(',').map(r => {
        const email = r.match(/<([^>]+)>/) ? r.match(/<([^>]+)>/)![1] : r.trim();
        const name = r.replace(/<[^>]+>/, "").trim().replace(/"/g, "");
        return { email, name };
      });
    };

    const toRecipients = parseRecipients(to);
    const ccRecipients = parseRecipients(cc);
    const bccRecipients = parseRecipients(bcc);
    const allRecipients = [...toRecipients, ...ccRecipients, ...bccRecipients];

    // Extract attachments info
    const attachments = extractAttachments(messageData);
    const attachmentInfo = attachments.map(att => ({
      filename: att.filename,
      size: att.size,
      type: att.mimeType,
      id: att.attachmentId
    }));

    const messageRecord = {
      accountId: this.accountId,
      threadId: threadId,
      gmailMessageId: messageData.id,
      gmailThreadId: messageData.threadId,
      subject,
      snippet: messageData.snippet || "",
      senderEmail,
      senderName,
      toRecipients,
      ccRecipients,
      bccRecipients,
      allRecipients,
      dateSent: new Date(parseInt(messageData.internalDate)),
      internalDate: messageData.internalDate,
      hasAttachments: attachments.length > 0,
      attachmentCount: attachments.length,
      attachmentInfo,
      totalAttachmentSize: attachments.reduce((sum, att) => sum + att.size, 0),
      gmailLabels: messageData.labelIds || [],
      isUnread: messageData.labelIds?.includes("UNREAD") || false,
      isImportant: messageData.labelIds?.includes("IMPORTANT") || false,
      isStarred: messageData.labelIds?.includes("STARRED") || false,
      messageSize: messageData.sizeEstimate || 0,
      processingStatus: "pending" as const
    };

    if (existingMessage.length === 0) {
      // Create new message
      const [newMessage] = await db.insert(emailMessages).values(messageRecord).returning();
      
      // Store full content
      await this.storeMessageContent(newMessage.id, messageData);
      
      // Queue entity extraction if enabled
      if (process.env.ENABLE_ENTITY_EXTRACTION === 'true') {
        try {
          const { addEntityExtractionJob } = await import('@/lib/queue/email-sync-queue');
          await addEntityExtractionJob({
            messageId: newMessage.id,
            accountId: this.accountId,
            userId: this.clerkUserId
          });
        } catch (error) {
          console.error('Failed to queue entity extraction:', error);
          // Don't fail the sync if entity extraction queueing fails
        }
      }
    } else {
      // Update existing message
      await db.update(emailMessages)
        .set({
          ...messageRecord,
          updatedAt: new Date()
        })
        .where(eq(emailMessages.id, existingMessage[0].id));
    }
  }

  /**
   * Store full message content
   */
  private async storeMessageContent(messageId: number, messageData: any): Promise<void> {
    try {
      const { html, text } = extractEmailBody(messageData);
      const headers = messageData.payload?.headers || [];
      
      // Create content hash for deduplication
      const contentHash = crypto.createHash('sha256')
        .update(html || text || "")
        .digest('hex');

      await db.insert(emailContent).values({
        messageId,
        htmlContent: html,
        textContent: text,
        rawHeaders: headers,
        contentSize: (html || text || "").length,
        contentHash
      });
    } catch (error) {
      console.error("Failed to store message content:", error);
    }
  }

  /**
   * Process a new message (for incremental sync)
   */
  private async processNewMessage(messageId: string): Promise<void> {
    try {
      const messageData = await gmailApi.getMessage(messageId, "full");
      
      // Find or create thread
      const threadId = messageData.threadId;
      const existingThread = await db.select().from(emailThreads)
        .where(and(
          eq(emailThreads.accountId, this.accountId),
          eq(emailThreads.gmailThreadId, threadId)
        ))
        .limit(1);

      let threadRecord;
      if (existingThread.length === 0) {
        // Create new thread
        const [newThread] = await db.insert(emailThreads).values({
          accountId: this.accountId,
          gmailThreadId: threadId,
          messageCount: 1,
          unreadCount: messageData.labelIds?.includes("UNREAD") ? 1 : 0,
          firstMessageDate: new Date(parseInt(messageData.internalDate)),
          lastMessageDate: new Date(parseInt(messageData.internalDate)),
          lastMessageInternalDate: messageData.internalDate,
        }).returning();
        threadRecord = newThread;
      } else {
        threadRecord = existingThread[0];
        // Update thread counts
        await db.update(emailThreads)
          .set({
            messageCount: sql`${emailThreads.messageCount} + 1`,
            unreadCount: messageData.labelIds?.includes("UNREAD") 
              ? sql`${emailThreads.unreadCount} + 1` 
              : emailThreads.unreadCount,
            lastMessageDate: new Date(parseInt(messageData.internalDate)),
            lastMessageInternalDate: messageData.internalDate,
            updatedAt: new Date()
          })
          .where(eq(emailThreads.id, threadRecord.id));
      }

      // Process the message
      await this.processMessage(messageData, threadRecord.id);
    } catch (error) {
      console.error("Failed to process new message:", error);
      throw error;
    }
  }

  /**
   * Delete a message
   */
  private async deleteMessage(messageId: string): Promise<void> {
    try {
      await db.delete(emailMessages)
        .where(and(
          eq(emailMessages.accountId, this.accountId),
          eq(emailMessages.gmailMessageId, messageId)
        ));
    } catch (error) {
      console.error("Failed to delete message:", error);
      throw error;
    }
  }

  /**
   * Update message labels
   */
  private async updateMessageLabels(history: any): Promise<void> {
    // Implementation for updating message labels based on history
    // This would update the gmailLabels field in emailMessages table
  }

  /**
   * Update sync status
   */
  private async updateSyncStatus(status: string, errorMessage?: string): Promise<void> {
    await db.update(emailAccounts)
      .set({
        syncStatus: status,
        syncErrorMessage: errorMessage || null,
        updatedAt: new Date()
      })
      .where(eq(emailAccounts.id, this.accountId));
  }

  /**
   * Get stored threads for the account
   */
  async getStoredThreads(query?: string, limit = 50): Promise<any[]> {
    const account = await this.getAccount();
    
    let dbQuery = db.select({
      id: emailThreads.id,
      gmailThreadId: emailThreads.gmailThreadId,
      subject: emailThreads.subject,
      snippet: emailThreads.snippet,
      messageCount: emailThreads.messageCount,
      unreadCount: emailThreads.unreadCount,
      hasAttachments: emailThreads.hasAttachments,
      lastMessageDate: emailThreads.lastMessageDate,
      latestSenderEmail: emailThreads.latestSenderEmail,
      latestSenderName: emailThreads.latestSenderName,
      gmailLabels: emailThreads.gmailLabels,
    })
    .from(emailThreads)
    .where(eq(emailThreads.accountId, this.accountId))
    .orderBy(desc(emailThreads.lastMessageDate))
    .limit(limit);

    const threads = await dbQuery;

    // Transform to match expected format
    return threads.map(thread => ({
      threadId: thread.gmailThreadId,
      subject: thread.subject,
      snippet: thread.snippet,
      messageCount: thread.messageCount,
      hasUnread: (thread.unreadCount || 0) > 0,
      latestDate: thread.lastMessageDate?.toISOString(),
      latestFrom: thread.latestSenderName || thread.latestSenderEmail || "Unknown",
      messages: [], // Will be populated when needed
      summary: {
        totalMessages: thread.messageCount,
        unreadCount: thread.unreadCount,
        participants: 1,
        dateRange: {
          latest: thread.lastMessageDate?.toISOString() || "",
          oldest: thread.lastMessageDate?.toISOString() || ""
        }
      }
    }));
  }

  /**
   * Get stored messages for a thread
   */
  async getStoredThreadMessages(threadId: string): Promise<any[]> {
    const account = await this.getAccount();
    
    const messages = await db.select({
      id: emailMessages.id,
      gmailMessageId: emailMessages.gmailMessageId,
      gmailThreadId: emailMessages.gmailThreadId,
      subject: emailMessages.subject,
      snippet: emailMessages.snippet,
      senderEmail: emailMessages.senderEmail,
      senderName: emailMessages.senderName,
      dateSent: emailMessages.dateSent,
      internalDate: emailMessages.internalDate,
      gmailLabels: emailMessages.gmailLabels,
      isUnread: emailMessages.isUnread,
    })
    .from(emailMessages)
    .innerJoin(emailThreads, eq(emailMessages.threadId, emailThreads.id))
    .where(and(
      eq(emailThreads.accountId, this.accountId),
      eq(emailThreads.gmailThreadId, threadId)
    ))
    .orderBy(emailMessages.dateSent);

    return messages.map(msg => ({
      id: msg.gmailMessageId,
      threadId: msg.gmailThreadId,
      subject: msg.subject,
      from: msg.senderName ? `${msg.senderName} <${msg.senderEmail}>` : msg.senderEmail,
      to: "", // Could be populated from toRecipients if needed
      date: msg.dateSent?.toISOString(),
      snippet: msg.snippet,
      labelIds: msg.gmailLabels || [],
      internalDate: msg.internalDate,
    }));
  }
}
