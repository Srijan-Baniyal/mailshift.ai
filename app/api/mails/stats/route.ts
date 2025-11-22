import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { gmailApi } from "@/lib/EmailUtilities/server-api-client";
import { db } from "@/database/client";
import { gmailStats } from "@/database/schema";
import { eq } from "drizzle-orm";
import { storeGmailStats } from "@/actions/store/StoreStats";
import { EmailCache } from "@/lib/cache/redis-cache";

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    // Try Redis cache first for instant response (1-3 minutes cache)
    try {
      const cachedStats = await EmailCache.getStats(userId);
      if (cachedStats) {
        return NextResponse.json({
          ...cachedStats,
          source: 'redis-cache',
          cached: true
        });
      }
    } catch (error) {
      console.error("Redis cache read error for stats:", error);
      // Continue to database layer
    }

    // Check if stats exist in database for this user
    let existingStats: any[] = [];
    try {
      existingStats = await db
        .select()
        .from(gmailStats)
        .where(eq(gmailStats.clerkUserId, userId))
        .limit(1);
    } catch (dbError) {
      console.error("Database connection error, falling back to Gmail API:", dbError);
      // Continue to fetch fresh data from Gmail API
    }

    // If stats exist and are less than 5 minutes old, return them
    if (existingStats.length > 0) {
      const stats = existingStats[0];
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
      
      if (stats.lastFetchedAt > fiveMinutesAgo) {
        // Return cached stats from database
        const response = {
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
          timestamp: stats.lastFetchedAt.toISOString(),
          source: 'database',
        };
        
        // Cache in Redis for fast subsequent access
        EmailCache.cacheStats(userId, response).catch(err => 
          console.error('Failed to cache stats in Redis:', err)
        );
        
        return NextResponse.json(response);
      }
    }

    const labelsData = await gmailApi.getLabels();
    const profileData = await gmailApi.getProfile();
    const importantLabels = [
      "INBOX",
      "SENT",
      "DRAFT",
      "SPAM",
      "TRASH",
      "STARRED",
      "IMPORTANT",
    ];
    const labelStats: any = {};
    const additionalLabels: any = {};
    const labelMap: any = {};
    labelsData.labels.forEach((label: any) => {
      labelMap[label.id] = label;
    });
    for (const labelId of importantLabels) {
      const label = labelMap[labelId];
      if (label) {
        try {
          let totalMessages = 0;
          let totalThreads = 0;
          if (labelId === "INBOX") {
            totalMessages = profileData.messagesTotal || 0;
            totalThreads = profileData.threadsTotal || 0;
          } else {
            try {
              const messagesData = await gmailApi.getMessagesForLabel(labelId);
              totalMessages = messagesData.resultSizeEstimate || 0;
            } catch (error) {
              console.error(
                `Error getting messages for label ${labelId}:`,
                error
              );
              totalMessages = 0;
            }

            try {
              const threadsData = await gmailApi.getThreadsForLabel(labelId);
              totalThreads = threadsData.resultSizeEstimate || 0;
            } catch (error) {
              console.error(
                `Error getting threads for label ${labelId}:`,
                error
              );
              totalThreads = 0;
            }
          }
          let unreadMessages = 0;
          try {
            const unreadData = await gmailApi.getUnreadMessages(labelId);
            unreadMessages = unreadData.resultSizeEstimate || 0;
          } catch (error) {
            console.error(
              `Error getting unread messages for label ${labelId}:`,
              error
            );
            unreadMessages = 0;
          }
          let unreadThreads = 0;
          try {
            const unreadThreadsData = await gmailApi.getUnreadThreads(labelId);
            unreadThreads = unreadThreadsData.resultSizeEstimate || 0;
          } catch (error) {
            console.error(
              `Error getting unread threads for label ${labelId}:`,
              error
            );
            unreadThreads = 0;
          }

          labelStats[labelId] = {
            id: label.id,
            name: label.name,
            type: label.type,
            messagesTotal: totalMessages,
            messagesUnread: unreadMessages,
            threadsTotal: totalThreads,
            threadsUnread: unreadThreads,
            listVisibility: label.labelListVisibility || "N/A",
            messageVisibility: label.messageListVisibility || "N/A",
          };
        } catch (error) {
          console.error(`Error getting stats for label ${labelId}:`, error);
          // Fallback to 0 values
          labelStats[labelId] = {
            id: label.id,
            name: label.name,
            type: label.type,
            messagesTotal: 0,
            messagesUnread: 0,
            threadsTotal: 0,
            threadsUnread: 0,
            listVisibility: label.labelListVisibility || "N/A",
            messageVisibility: label.messageListVisibility || "N/A",
          };
        }
      }
    }
    const inboxStats = labelStats["INBOX"] || {
      messagesTotal: 0,
      messagesUnread: 0,
      threadsTotal: 0,
      threadsUnread: 0,
    };

    const readMessages = inboxStats.messagesTotal - inboxStats.messagesUnread;
    const readThreads = inboxStats.threadsTotal - inboxStats.threadsUnread;
    const unreadPercentage =
      inboxStats.messagesTotal > 0
        ? (
            (inboxStats.messagesUnread / inboxStats.messagesTotal) *
            100
          ).toFixed(1)
        : "0.0";
    const readPercentage =
      inboxStats.messagesTotal > 0
        ? ((readMessages / inboxStats.messagesTotal) * 100).toFixed(1)
        : "0.0";
    Object.keys(labelStats).forEach((labelId) => {
      if (labelId !== "INBOX") {
        additionalLabels[labelId] = labelStats[labelId];
      }
    });

    const response = {
      inbox: {
        totalMessages: inboxStats.messagesTotal,
        totalThreads: inboxStats.threadsTotal,
        unreadMessages: inboxStats.messagesUnread,
        unreadThreads: inboxStats.threadsUnread,
        readMessages: readMessages,
        readThreads: readThreads,
        unreadPercentage: parseFloat(unreadPercentage),
        readPercentage: parseFloat(readPercentage),
        labelInfo: {
          id: "INBOX",
          name: "INBOX",
          type: "system",
          listVisibility: labelStats["INBOX"]?.listVisibility || "N/A",
          messageVisibility: labelStats["INBOX"]?.messageVisibility || "N/A",
        },
      },
      otherLabels: additionalLabels,
      profile: {
        emailAddress: profileData.emailAddress,
        messagesTotal: profileData.messagesTotal,
        threadsTotal: profileData.threadsTotal,
        historyId: profileData.historyId,
      },
      timestamp: new Date().toISOString(),
      source: 'gmail-api',
    };

    // Cache in Redis for fast subsequent access
    EmailCache.cacheStats(userId, response).catch(err => 
      console.error('Failed to cache stats in Redis:', err)
    );

    // Store stats in database via shared server action
    try {
      const storeResult = await storeGmailStats({
        inboxTotalMessages: inboxStats.messagesTotal,
        inboxTotalThreads: inboxStats.threadsTotal,
        inboxUnreadMessages: inboxStats.messagesUnread,
        inboxUnreadThreads: inboxStats.threadsUnread,
        inboxReadMessages: readMessages,
        inboxReadThreads: readThreads,
        inboxUnreadPercentage: parseFloat(unreadPercentage),
        inboxReadPercentage: parseFloat(readPercentage),
        inboxLabelInfo: {
          id: "INBOX",
          name: "INBOX",
          type: "system",
          listVisibility: labelStats["INBOX"]?.listVisibility || "N/A",
          messageVisibility: labelStats["INBOX"]?.messageVisibility || "N/A",
        },
        otherLabels: additionalLabels,
        profileEmailAddress: profileData.emailAddress,
        profileMessagesTotal: profileData.messagesTotal,
        profileThreadsTotal: profileData.threadsTotal,
        profileHistoryId: profileData.historyId,
      });
      
      if (storeResult.success) {
        console.log(`📊 Stats ${storeResult.changed ? 'updated' : 'unchanged'}: ${storeResult.message}`);
      }
    } catch (dbError) {
      console.error("Error storing stats in database:", dbError);
      // Don't fail the request if database storage fails
    }

    return NextResponse.json(response);
  } catch (error) {
    console.error("Error getting Gmail stats:", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
