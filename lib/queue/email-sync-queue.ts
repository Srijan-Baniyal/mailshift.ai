import Bull from 'bull';
import { EmailSyncEngine } from '@/lib/EmailUtilities/email-sync-engine';
import { invalidateUserEmailCache } from '@/lib/cache/redis-cache';

export interface SyncJobData {
  userId: string;
  accountId: number;
  syncType: 'incremental' | 'full';
  historyId?: string;
  maxThreads?: number;
}

// Create Redis connection config
const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD || undefined,
  maxRetriesPerRequest: 3,
  enableReadyCheck: true,
  retryStrategy: (times: number) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  }
};

// Create sync queue
export const emailSyncQueue = new Bull<SyncJobData>('email-sync', {
  redis: redisConfig,
  settings: {
    stalledInterval: 30000, // Check for stalled jobs every 30s
    maxStalledCount: 1, // Jobs can be stalled once before failing
    lockDuration: 60000, // Lock jobs for 60s
  },
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: 100, // Keep last 100 completed jobs
    removeOnFail: 200, // Keep last 200 failed jobs
  }
});

// Create watch renewal queue (runs daily)
export const watchRenewalQueue = new Bull('watch-renewal', {
  redis: redisConfig,
  settings: {
    stalledInterval: 60000,
    maxStalledCount: 1,
  },
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
  }
});

// Process email sync jobs
emailSyncQueue.process('sync', 5, async (job) => {
  const { userId, accountId, syncType, historyId, maxThreads } = job.data;
  
  console.log(`Processing ${syncType} sync for user ${userId}`);
  
  try {
    const syncEngine = new EmailSyncEngine(accountId, userId);
    
    // Update job progress
    await job.progress(10);
    
    let result;
    if (syncType === 'incremental') {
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
      console.error(`Failed to invalidate cache for user ${userId}:`, cacheError);
      // Don't fail the sync job if cache invalidation fails
    }
    
    return result;
  } catch (error) {
    console.error(`Sync failed for user ${userId}:`, error);
    throw error;
  }
});

// Process watch renewal jobs
watchRenewalQueue.process('renew', 3, async (job) => {
  const { accountId, userId } = job.data;
  
  console.log(`Renewing Gmail Watch for account ${accountId}`);
  
  try {
    const { gmailWatchAPI } = await import('@/lib/EmailUtilities/gmail-watch-api');
    const result = await gmailWatchAPI.setupWatch({
      topicName: process.env.PUBSUB_TOPIC_NAME || 'gmail-notifications',
      labelIds: ['INBOX', 'SENT', 'UNREAD'],
      labelFilterAction: 'include'
    });
    
    console.log(`Watch renewed for account ${accountId}:`, result);
    
    return result;
  } catch (error) {
    console.error(`Watch renewal failed for account ${accountId}:`, error);
    throw error;
  }
});

// Queue event handlers
emailSyncQueue.on('completed', (job, result) => {
  console.log(`Job ${job.id} completed:`, result);
});

emailSyncQueue.on('failed', (job, err) => {
  console.error(`Job ${job?.id} failed:`, err);
});

emailSyncQueue.on('stalled', (job) => {
  console.warn(`Job ${job.id} has stalled`);
});

watchRenewalQueue.on('completed', (job, result) => {
  console.log(`Watch renewal job ${job.id} completed:`, result);
});

watchRenewalQueue.on('failed', (job, err) => {
  console.error(`Watch renewal job ${job?.id} failed:`, err);
});

// Helper function to add sync job to queue
export async function addSyncJob(data: SyncJobData, priority?: number) {
  return emailSyncQueue.add('sync', data, {
    priority: priority || 5, // Lower number = higher priority
    delay: 1000, // Wait 1 second before processing (debounce rapid notifications)
  });
}

// Helper function to add watch renewal job
export async function addWatchRenewalJob(accountId: number, userId: string) {
  return watchRenewalQueue.add('renew', { accountId, userId }, {
    priority: 1,
    jobId: `renew-${accountId}`, // Prevent duplicate renewal jobs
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
  ] = await Promise.all([
    emailSyncQueue.getWaitingCount(),
    emailSyncQueue.getActiveCount(),
    emailSyncQueue.getCompletedCount(),
    emailSyncQueue.getFailedCount(),
    watchRenewalQueue.getWaitingCount(),
    watchRenewalQueue.getActiveCount(),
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
    }
  };
}

// Graceful shutdown
export async function closeQueues() {
  await Promise.all([
    emailSyncQueue.close(),
    watchRenewalQueue.close(),
  ]);
}
