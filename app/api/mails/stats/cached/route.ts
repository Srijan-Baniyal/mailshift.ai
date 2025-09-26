import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/database/client";
import { gmailStats } from "@/database/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    const existingStats = await db
      .select()
      .from(gmailStats)
      .where(eq(gmailStats.clerkUserId, userId))
      .limit(1);

    if (existingStats.length === 0) {
      return NextResponse.json({ message: "No cached stats" }, { status: 204 });
    }

    const stats = existingStats[0];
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
      timestamp: stats.lastFetchedAt?.toISOString?.() || new Date().toISOString(),
      source: 'database',
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Error getting cached Gmail stats:", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}


