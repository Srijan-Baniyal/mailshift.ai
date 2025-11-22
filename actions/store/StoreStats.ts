"use server";

import { db } from "@/database/client";
import { gmailStats } from "@/database/schema";
import { eq } from "drizzle-orm";
import { auth } from "@clerk/nextjs/server";

interface GmailStatsInput {
  // Inbox stats
  inboxTotalMessages: number;
  inboxTotalThreads: number;
  inboxUnreadMessages: number;
  inboxUnreadThreads: number;
  inboxReadMessages: number;
  inboxReadThreads: number;
  inboxUnreadPercentage: number;
  inboxReadPercentage: number;

  // Label info
  inboxLabelInfo?: any;
  otherLabels?: any;

  // Profile info
  profileEmailAddress?: string;
  profileMessagesTotal?: number;
  profileThreadsTotal?: number;
  profileHistoryId?: string;
}

export async function storeGmailStats(stats: GmailStatsInput) {
  try {
    // Get the authenticated user
    const { userId } = await auth();

    if (!userId) {
      return {
        success: false,
        error: "User not authenticated",
      };
    }

    // Check if stats already exist for this user
    const existingStats = await db
      .select()
      .from(gmailStats)
      .where(eq(gmailStats.clerkUserId, userId))
      .limit(1);

    const statsData = {
      clerkUserId: userId,
      ...stats,
      lastFetchedAt: new Date(),
      updatedAt: new Date(),
    };

    let result;

    if (existingStats.length > 0) {
      // Check if data has actually changed (compare key metrics)
      const existing = existingStats[0];
      const hasChanged = 
        existing.inboxTotalMessages !== stats.inboxTotalMessages ||
        existing.inboxUnreadMessages !== stats.inboxUnreadMessages ||
        existing.inboxTotalThreads !== stats.inboxTotalThreads ||
        existing.profileMessagesTotal !== stats.profileMessagesTotal;

      if (!hasChanged) {
        // Data hasn't changed, just update lastFetchedAt timestamp
        result = await db
          .update(gmailStats)
          .set({ 
            lastFetchedAt: new Date(),
          })
          .where(eq(gmailStats.clerkUserId, userId))
          .returning();
        
        return {
          success: true,
          data: result[0],
          isUpdate: true,
          changed: false,
          message: "Stats unchanged, updated timestamp only"
        };
      }

      // Data has changed, perform full update
      result = await db
        .update(gmailStats)
        .set(statsData)
        .where(eq(gmailStats.clerkUserId, userId))
        .returning();
    } else {
      // Insert new stats
      result = await db
        .insert(gmailStats)
        .values({
          ...statsData,
          createdAt: new Date(),
        })
        .returning();
    }

    return {
      success: true,
      data: result[0],
      isUpdate: existingStats.length > 0,
      changed: true,
      message: existingStats.length > 0 ? "Stats updated with new data" : "Stats created"
    };
  } catch (error) {
    console.error("Error storing Gmail stats:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to store stats",
    };
  }
}

// Get stored stats for the current user
export async function getStoredStats() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return {
        success: false,
        error: "User not authenticated",
      };
    }

    const stats = await db
      .select()
      .from(gmailStats)
      .where(eq(gmailStats.clerkUserId, userId))
      .limit(1);

    if (stats.length === 0) {
      return {
        success: true,
        data: null,
        message: "No stats found for user",
      };
    }

    return {
      success: true,
      data: stats[0],
    };
  } catch (error) {
    console.error("Error fetching Gmail stats:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch stats",
    };
  }
}

// Delete stats for the current user
export async function deleteStoredStats() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return {
        success: false,
        error: "User not authenticated",
      };
    }

    const deleted = await db
      .delete(gmailStats)
      .where(eq(gmailStats.clerkUserId, userId))
      .returning();

    return {
      success: true,
      deleted: deleted.length > 0,
      message:
        deleted.length > 0
          ? "Stats deleted successfully"
          : "No stats found to delete",
    };
  } catch (error) {
    console.error("Error deleting Gmail stats:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to delete stats",
    };
  }
}
