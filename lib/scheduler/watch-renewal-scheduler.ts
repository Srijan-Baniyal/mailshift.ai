import { db } from "@/database/client";
import { emailAccounts } from "@/database/schema";
import { eq, sql } from "drizzle-orm";

/**
 * Watch Renewal Scheduler
 * 
 * Gmail Watch subscriptions expire after 7 days. This scheduler ensures
 * that watches are renewed automatically before expiration.
 * 
 * Note: Bull queues only work in worker environments, not serverless.
 */

// Store watch expiration info in database
export interface WatchInfo {
  accountId: number;
  userId: string;
  emailAddress: string;
  expirationDate: Date;
  historyId: string;
}

/**
 * Add watch expiration tracking to email_accounts table
 * This should be done via migration, but we'll add it programmatically for now
 */
export async function ensureWatchExpirationColumn() {
  try {
    // Add watch_expiration column if it doesn't exist
    await db.execute(sql`
      ALTER TABLE email_accounts 
      ADD COLUMN IF NOT EXISTS watch_expiration TIMESTAMP,
      ADD COLUMN IF NOT EXISTS watch_active BOOLEAN DEFAULT FALSE
    `);
  } catch (error) {
    console.error("Error ensuring watch expiration column:", error);
  }
}

/**
 * Schedule watch renewal for an account
 * Called after setting up a watch
 */
export async function scheduleWatchRenewal(
  accountId: number,
  userId: string,
  expirationMs: number
) {
  const expirationDate = new Date(expirationMs);
  
  // Schedule renewal 1 day before expiration (6 days from now)
  const renewalDate = new Date(expirationMs - (24 * 60 * 60 * 1000));
  const delayMs = renewalDate.getTime() - Date.now();
  
  console.log(`Scheduling watch renewal for account ${accountId}`);
  console.log(`Current time: ${new Date().toISOString()}`);
  console.log(`Expiration: ${expirationDate.toISOString()}`);
  console.log(`Renewal scheduled for: ${renewalDate.toISOString()}`);
  console.log(`Delay: ${Math.floor(delayMs / 1000 / 60 / 60)} hours`);
  
  // Update account with watch info
  await db.execute(sql`
    UPDATE email_accounts 
    SET watch_expiration = ${expirationDate.toISOString()},
        watch_active = TRUE,
        updated_at = NOW()
    WHERE id = ${accountId}
  `);
  
  // Add renewal job to queue (only if queue is available)
  if (delayMs > 0) {
    try {
      const { addWatchRenewalJob } = await import("@/lib/queue/email-sync-queue");
      await addWatchRenewalJob(accountId, userId);
    } catch (error) {
      console.warn("Queue not available, watch renewal must be handled by worker:", error);
    }
  } else {
    console.warn(`Watch already expired or expiring soon for account ${accountId}`);
  }
}

/**
 * Check for watches that need renewal
 * This should be called periodically (e.g., daily cron job)
 */
export async function checkExpiredWatches() {
  try {
    console.log("Checking for expired watches...");
    
    // Find accounts with watches expiring in the next 24 hours
    const expiringWatches = await db.execute(sql`
      SELECT id, clerk_user_id, email_address, watch_expiration
      FROM email_accounts
      WHERE watch_active = TRUE
      AND watch_expiration IS NOT NULL
      AND watch_expiration <= NOW() + INTERVAL '24 hours'
    `);
    
    if (!expiringWatches.rows || expiringWatches.rows.length === 0) {
      console.log("No watches need renewal");
      return;
    }
    
    console.log(`Found ${expiringWatches.rows.length} watches that need renewal`);
    
    // Dynamic import for queue
    const { addWatchRenewalJob } = await import("@/lib/queue/email-sync-queue");
    
    // Schedule renewal for each account
    for (const row of expiringWatches.rows) {
      const accountId = row.id as number;
      const userId = row.clerk_user_id as string;
      const emailAddress = row.email_address as string;
      
      console.log(`Scheduling renewal for account ${accountId} (${emailAddress})`);
      
      try {
        await addWatchRenewalJob(accountId, userId);
      } catch (error) {
        console.error(`Failed to schedule renewal for account ${accountId}:`, error);
      }
    }
    
  } catch (error) {
    console.error("Error checking expired watches:", error);
    throw error;
  }
}

/**
 * Setup recurring check for expired watches
 * This uses Bull's repeat feature to run daily
 */
export async function setupWatchRenewalScheduler() {
  try {
    console.log("Setting up watch renewal scheduler...");
    
    // Ensure watch expiration columns exist
    await ensureWatchExpirationColumn();
    
    // Dynamic import for queue (only in worker environment)
    const { watchRenewalQueue } = await import("@/lib/queue/email-sync-queue");
    
    // Add a repeatable job that runs daily at 2 AM
    await watchRenewalQueue.add(
      'check-expired',
      {},
      {
        repeat: {
          cron: '0 2 * * *', // Every day at 2 AM
        },
        jobId: 'watch-renewal-checker', // Prevent duplicate jobs
      }
    );
    
    console.log("Watch renewal scheduler setup complete");
    
    // Process the check-expired jobs
    watchRenewalQueue.process('check-expired', async (job) => {
      console.log("Running scheduled watch expiration check...");
      await checkExpiredWatches();
      return { checked: true, timestamp: new Date().toISOString() };
    });
    
  } catch (error) {
    console.error("Error setting up watch renewal scheduler:", error);
    throw error;
  }
}

/**
 * Manually trigger watch renewal check
 * Useful for testing or manual operations
 */
export async function triggerWatchRenewalCheck() {
  console.log("Manually triggering watch renewal check...");
  await checkExpiredWatches();
}

/**
 * Get watch renewal status for all accounts
 */
export async function getWatchRenewalStatus() {
  try {
    const result = await db.execute(sql`
      SELECT 
        id,
        email_address,
        watch_active,
        watch_expiration,
        CASE 
          WHEN watch_expiration IS NULL THEN 'Not configured'
          WHEN watch_expiration < NOW() THEN 'Expired'
          WHEN watch_expiration <= NOW() + INTERVAL '24 hours' THEN 'Expiring soon'
          ELSE 'Active'
        END as status,
        EXTRACT(EPOCH FROM (watch_expiration - NOW())) / 3600 as hours_until_expiration
      FROM email_accounts
      WHERE watch_active = TRUE
      ORDER BY watch_expiration ASC
    `);
    
    return result.rows;
  } catch (error) {
    console.error("Error getting watch renewal status:", error);
    throw error;
  }
}
