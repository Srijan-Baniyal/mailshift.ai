import Bull from "bull";
import { EmailSyncEngine } from "@/lib/EmailUtilities/email-sync-engine";
import { invalidateUserEmailCache } from "@/lib/cache/redis-cache";
import { extractEntitiesFromEmail } from "@/lib/knowledge-graph/entity-extractor";
import { processEmailForGraph } from "@/lib/knowledge-graph/neo4j-graph-service";
import { db } from "@/database/client";
import { emailMessages } from "@/database/schema";
import { eq } from "drizzle-orm";

export interface SyncJobData {
  userId: string;
  accountId: number;
  syncType: "incremental" | "full";
  historyId?: string;
  maxThreads?: number;
}

export interface EntityExtractionJobData {
  messageId: number;
  accountId: number;
  userId: string;
}

// Create Redis connection config
const redisConfig = {
  host: process.env.REDIS_HOST || "localhost",
  port: parseInt(process.env.REDIS_PORT || "6379"),
  password: process.env.REDIS_PASSWORD || undefined,
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  retryStrategy: (times: number) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
};

// Create sync queue
export const emailSyncQueue = new Bull<SyncJobData>("email-sync", {
  redis: redisConfig,
  settings: {
    stalledInterval: 30000, // Check for stalled jobs every 30s
    maxStalledCount: 1, // Jobs can be stalled once before failing
    lockDuration: 60000, // Lock jobs for 60s
  },
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 2000,
    },
    removeOnComplete: 100, // Keep last 100 completed jobs
    removeOnFail: 200, // Keep last 200 failed jobs
  },
});

// Create watch renewal queue (runs daily)
export const watchRenewalQueue = new Bull("watch-renewal", {
  redis: redisConfig,
  settings: {
    stalledInterval: 60000,
    maxStalledCount: 1,
  },
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 5000,
    },
  },
});

// Create entity extraction queue
export const entityExtractionQueue = new Bull<EntityExtractionJobData>(
  "entity-extraction",
  {
    redis: redisConfig,
    settings: {
      stalledInterval: 60000,
      maxStalledCount: 1,
    },
    defaultJobOptions: {
      attempts: 2,
      backoff: {
        type: "exponential",
        delay: 3000,
      },
      removeOnComplete: 100,
      removeOnFail: 50,
    },
  }
);

// Process email sync jobs
emailSyncQueue.process("sync", 5, async (job) => {
  const { userId, accountId, syncType, historyId, maxThreads } = job.data;

  console.log(`Processing ${syncType} sync for user ${userId}`);

  try {
    const syncEngine = new EmailSyncEngine(accountId, userId);

    // Update job progress
    await job.progress(10);

    let result;
    if (syncType === "incremental") {
      result = await syncEngine.performIncrementalSync(historyId);
    } else {
      result = await syncEngine.performFullSync(maxThreads || 1000);
    }

    // Update job progress
    await job.progress(100);

    console.log(`Sync completed for user ${userId}:`, result);

    // Invalidate user's email cache after successful sync
    try {
      await invalidateUserEmailCache(userId);
      console.log(`Cache invalidated for user ${userId} after sync`);
    } catch (cacheError) {
      console.error(
        `Failed to invalidate cache for user ${userId}:`,
        cacheError
      );
      // Don't fail the sync job if cache invalidation fails
    }

    return result;
  } catch (error) {
    console.error(`Sync failed for user ${userId}:`, error);
    throw error;
  }
});

// Process watch renewal jobs
watchRenewalQueue.process("renew", 3, async (job) => {
  const { accountId, userId } = job.data;

  console.log(`Renewing Gmail Watch for account ${accountId}`);

  try {
    const { gmailWatchAPI } = await import(
      "@/lib/EmailUtilities/gmail-watch-api"
    );
    const result = await gmailWatchAPI.setupWatch({
      topicName: process.env.PUBSUB_TOPIC_NAME || "gmail-notifications",
      labelIds: ["INBOX", "SENT", "UNREAD"],
      labelFilterAction: "include",
    });

    console.log(`Watch renewed for account ${accountId}:`, result);

    return result;
  } catch (error) {
    console.error(`Watch renewal failed for account ${accountId}:`, error);
    throw error;
  }
});

// Process entity extraction jobs
entityExtractionQueue.process("extract", 3, async (job) => {
  const { messageId, accountId, userId } = job.data;

  console.log(`Extracting entities for message ${messageId}`);

  try {
    // Fetch email from database
    const messages = await db
      .select()
      .from(emailMessages)
      .where(eq(emailMessages.id, messageId))
      .limit(1);

    if (messages.length === 0) {
      console.warn(`Message ${messageId} not found`);
      return { success: false, reason: "Message not found" };
    }

    const message = messages[0];

    // Skip if no content to extract from
    if (!message.subject && !message.bodyPreview) {
      console.log(`Message ${messageId} has no content to extract`);
      return { success: false, reason: "No content" };
    }

    // Update job progress
    await job.progress(30);

    // Extract entities
    const extractionResult = await extractEntitiesFromEmail(
      message.subject || "",
      message.bodyPreview || "",
      message.senderEmail || "",
      message.senderName || undefined,
      (message.toRecipients as any[]) || []
    );

    // Store in Neo4j if entities found
    if (extractionResult.entities.length > 0) {
      await processEmailForGraph(
        extractionResult,
        accountId,
        messageId,
        message.subject || "",
        message.dateSent || new Date(),
        message.senderEmail || "",
        ((message.toRecipients as any[]) || [])
          .map((r: any) => r.email)
          .filter(Boolean)
      );

      console.log(
        `Extracted ${extractionResult.entities.length} entities for message ${messageId}`
      );
    }

    // Update job progress
    await job.progress(70);

    // Generate embedding if enabled
    if (
      process.env.ENABLE_EMBEDDINGS === "true" &&
      !message.embeddingGeneratedAt
    ) {
      try {
        const { generateEmailEmbedding } = await import(
          "@/lib/graph-rag/embedding-service"
        );
        const { emailContent } = await import("@/database/schema");

        // Fetch full content for better embeddings
        const contentRecords = await db
          .select()
          .from(emailContent)
          .where(eq(emailContent.messageId, messageId))
          .limit(1);

        const bodyText =
          contentRecords[0]?.textContent || message.bodyPreview || "";

        // Generate embedding
        const embeddingResult = await generateEmailEmbedding(
          message.subject || "",
          bodyText,
          message.snippet || ""
        );

        // Store embedding in database
        await db
          .update(emailMessages)
          .set({
            embedding: `[${embeddingResult.embedding.join(",")}]`,
            embeddingModel: embeddingResult.model,
            embeddingGeneratedAt: new Date(),
          })
          .where(eq(emailMessages.id, messageId));

        console.log(`Generated embedding for message ${messageId}`);
      } catch (embeddingError) {
        console.error(
          `Failed to generate embedding for message ${messageId}:`,
          embeddingError
        );
        // Don't fail the job if embedding generation fails
      }
    }

    // Mark message as processed
    await db.update(emailMessages)
      .set({ processingStatus: 'processed' })
      .where(eq(emailMessages.id, messageId));
    
    // Update job progress
    await job.progress(100);
    
    return {
      success: true,
      entitiesCount: extractionResult.entities.length,
      entityTypes: extractionResult.entities.reduce((acc: any, e: any) => {
        acc[e.type] = (acc[e.type] || 0) + 1;
        return acc;
      }, {}),
      embeddingGenerated: process.env.ENABLE_EMBEDDINGS === 'true'
    };
  } catch (error) {
    console.error(`Entity extraction failed for message ${messageId}:`, error);
    throw error;
  }
});

// Queue event handlers
emailSyncQueue.on("completed", (job, result) => {
  console.log(`Job ${job.id} completed:`, result);
});

emailSyncQueue.on("failed", (job, err) => {
  console.error(`Job ${job?.id} failed:`, err);
});

emailSyncQueue.on("stalled", (job) => {
  console.warn(`Job ${job.id} has stalled`);
});

watchRenewalQueue.on("completed", (job, result) => {
  console.log(`Watch renewal job ${job.id} completed:`, result);
});

watchRenewalQueue.on("failed", (job, err) => {
  console.error(`Watch renewal job ${job?.id} failed:`, err);
});

entityExtractionQueue.on("completed", (job, result) => {
  console.log(`Entity extraction job ${job.id} completed:`, result);
});

entityExtractionQueue.on("failed", (job, err) => {
  console.error(`Entity extraction job ${job?.id} failed:`, err);
});

// Helper function to add sync job to queue
export async function addSyncJob(data: SyncJobData, priority?: number) {
  return emailSyncQueue.add("sync", data, {
    priority: priority || 5, // Lower number = higher priority
    delay: 1000, // Wait 1 second before processing (debounce rapid notifications)
  });
}

// Helper function to add watch renewal job
export async function addWatchRenewalJob(accountId: number, userId: string) {
  return watchRenewalQueue.add(
    "renew",
    { accountId, userId },
    {
      priority: 1,
      jobId: `renew-${accountId}`, // Prevent duplicate renewal jobs
    }
  );
}

// Helper function to add entity extraction job
export async function addEntityExtractionJob(data: EntityExtractionJobData) {
  // Only queue if entity extraction is enabled
  if (process.env.ENABLE_ENTITY_EXTRACTION !== "true") {
    return null;
  }

  return entityExtractionQueue.add("extract", data, {
    priority: 7, // Lower priority than sync jobs
    attempts: 2,
    delay: 2000, // Wait 2 seconds before processing
  });
}

// Helper function to get queue statistics
export async function getQueueStats() {
  const [
    syncWaiting,
    syncActive,
    syncCompleted,
    syncFailed,
    renewalWaiting,
    renewalActive,
    extractionWaiting,
    extractionActive,
    extractionCompleted,
    extractionFailed,
  ] = await Promise.all([
    emailSyncQueue.getWaitingCount(),
    emailSyncQueue.getActiveCount(),
    emailSyncQueue.getCompletedCount(),
    emailSyncQueue.getFailedCount(),
    watchRenewalQueue.getWaitingCount(),
    watchRenewalQueue.getActiveCount(),
    entityExtractionQueue.getWaitingCount(),
    entityExtractionQueue.getActiveCount(),
    entityExtractionQueue.getCompletedCount(),
    entityExtractionQueue.getFailedCount(),
  ]);

  return {
    emailSync: {
      waiting: syncWaiting,
      active: syncActive,
      completed: syncCompleted,
      failed: syncFailed,
    },
    watchRenewal: {
      waiting: renewalWaiting,
      active: renewalActive,
    },
    entityExtraction: {
      waiting: extractionWaiting,
      active: extractionActive,
      completed: extractionCompleted,
      failed: extractionFailed,
    },
  };
}

// Graceful shutdown
export async function closeQueues() {
  await Promise.all([
    emailSyncQueue.close(),
    watchRenewalQueue.close(),
    entityExtractionQueue.close(),
  ]);
}
