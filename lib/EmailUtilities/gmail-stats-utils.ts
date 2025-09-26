import { db } from "@/database/client";
import { gmailStats } from "@/database/schema";
import { eq } from "drizzle-orm";

export interface GmailStatsData {
  clerkUserId: string;
  inboxTotalMessages: number;
  inboxTotalThreads: number;
  inboxUnreadMessages: number;
  inboxUnreadThreads: number;
  inboxReadMessages: number;
  inboxReadThreads: number;
  inboxUnreadPercentage: number;
  inboxReadPercentage: number;
  inboxLabelInfo: any;
  otherLabels: any;
  profileEmailAddress?: string | null;
  profileMessagesTotal?: number | null;
  profileThreadsTotal?: number | null;
  profileHistoryId?: string | null;
  lastFetchedAt: Date;
  updatedAt: Date;
}

export class GmailStatsService {
  /**
   * Get Gmail stats for a user from the database
   */
  static async getStats(clerkUserId: string) {
    const stats = await db
      .select()
      .from(gmailStats)
      .where(eq(gmailStats.clerkUserId, clerkUserId))
      .limit(1);

    return stats.length > 0 ? stats[0] : null;
  }

  /**
   * Check if stats are stale (older than specified minutes)
   */
  static isStatsStale(stats: any, minutesThreshold: number = 5): boolean {
    if (!stats || !stats.lastFetchedAt) return true;
    
    const thresholdTime = new Date(Date.now() - minutesThreshold * 60 * 1000);
    return stats.lastFetchedAt < thresholdTime;
  }

  /**
   * Save or update Gmail stats for a user
   */
  static async saveStats(statsData: GmailStatsData) {
    const existingStats = await this.getStats(statsData.clerkUserId);

    if (existingStats) {
      // Update existing stats
      await db
        .update(gmailStats)
        .set({
          ...statsData,
          updatedAt: new Date(),
        })
        .where(eq(gmailStats.clerkUserId, statsData.clerkUserId));
    } else {
      // Insert new stats
      await db.insert(gmailStats).values({
        ...statsData,
        createdAt: new Date(),
      });
    }
  }

  /**
   * Delete Gmail stats for a user
   */
  static async deleteStats(clerkUserId: string) {
    await db
      .delete(gmailStats)
      .where(eq(gmailStats.clerkUserId, clerkUserId));
  }

  /**
   * Get all users with stats older than specified minutes
   */
  static async getUsersWithStaleStats(minutesThreshold: number = 5) {
    const thresholdTime = new Date(Date.now() - minutesThreshold * 60 * 1000);
    
    const staleStats = await db
      .select()
      .from(gmailStats)
      .where(eq(gmailStats.lastFetchedAt, thresholdTime));

    return staleStats;
  }

  /**
   * Format stats for API response
   */
  static formatStatsResponse(stats: any, source: 'database' | 'gmail-api' = 'database') {
    return {
      inbox: {
        totalMessages: stats.inboxTotalMessages,
        totalThreads: stats.inboxTotalThreads,
        unreadMessages: stats.inboxUnreadMessages,
        unreadThreads: stats.inboxUnreadThreads,
        readMessages: stats.inboxReadMessages,
        readThreads: stats.inboxReadThreads,
        unreadPercentage: stats.inboxUnreadPercentage,
        readPercentage: stats.inboxReadPercentage,
        labelInfo: stats.inboxLabelInfo,
      },
      otherLabels: stats.otherLabels,
      profile: {
        emailAddress: stats.profileEmailAddress,
        messagesTotal: stats.profileMessagesTotal,
        threadsTotal: stats.profileThreadsTotal,
        historyId: stats.profileHistoryId,
      },
      timestamp: stats.lastFetchedAt?.toISOString() || new Date().toISOString(),
      source,
    };
  }
}