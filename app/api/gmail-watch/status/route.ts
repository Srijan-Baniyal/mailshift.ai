import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/database/client";
import { emailAccounts } from "@/database/schema";
import { eq } from "drizzle-orm";
import { gmailWatchAPI } from "@/lib/EmailUtilities/gmail-watch-api";

/**
 * GET /api/gmail-watch/status - Get Gmail Watch status for the current user
 */
export async function GET() {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    
    // Get user's email account
    const accounts = await db.select().from(emailAccounts)
      .where(eq(emailAccounts.clerkUserId, userId))
      .limit(1);
    
    if (accounts.length === 0) {
      return NextResponse.json(
        { error: "No email account found" },
        { status: 404 }
      );
    }
    
    const account = accounts[0];
    
    // Get current watch status from Gmail
    const watchStatus = await gmailWatchAPI.getWatchStatus();
    
    return NextResponse.json({
      success: true,
      data: {
        account: {
          id: account.id,
          emailAddress: account.emailAddress,
          lastHistoryId: account.lastHistoryId,
          lastSyncAt: account.lastIncrementalSyncAt,
        },
        watch: {
          historyId: watchStatus.historyId,
          emailAddress: watchStatus.emailAddress,
          messagesTotal: watchStatus.messagesTotal,
          threadsTotal: watchStatus.threadsTotal,
        }
      }
    });
    
  } catch (error) {
    console.error("Gmail Watch status error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to get watch status"
      },
      { status: 500 }
    );
  }
}
