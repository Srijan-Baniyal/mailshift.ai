import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/database/client";
import { emailAccounts } from "@/database/schema";
import { eq } from "drizzle-orm";
import { gmailWatchAPI } from "@/lib/EmailUtilities/gmail-watch-api";

/**
 * POST /api/gmail-watch/setup - Setup Gmail Watch for the current user
 */
export async function POST(request: NextRequest) {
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
        { error: "No email account found. Please sync your emails first." },
        { status: 404 }
      );
    }
    
    const account = accounts[0];
    
    // Parse request body for custom configuration
    const body = await request.json().catch(() => ({}));
    const topicName = body.topicName || process.env.PUBSUB_TOPIC_NAME || 'gmail-notifications';
    const labelIds = body.labelIds || ['INBOX', 'SENT', 'UNREAD'];
    const labelFilterAction = body.labelFilterAction || 'include';
    
    // Setup Gmail Watch
    const watchResponse = await gmailWatchAPI.setupWatch({
      topicName,
      labelIds,
      labelFilterAction
    });
    
    // Update account with watch info
    await db.update(emailAccounts)
      .set({
        lastHistoryId: watchResponse.historyId,
        updatedAt: new Date()
      })
      .where(eq(emailAccounts.id, account.id));
    
    // Calculate expiration date
    const expirationMs = parseInt(watchResponse.expiration);
    const expirationDate = new Date(expirationMs);
    const daysUntilExpiration = Math.floor((expirationMs - Date.now()) / (1000 * 60 * 60 * 24));
    
    // Schedule automatic renewal before expiration
    const { scheduleWatchRenewal } = await import('@/lib/scheduler/watch-renewal-scheduler');
    await scheduleWatchRenewal(account.id, userId, expirationMs);
    
    return NextResponse.json({
      success: true,
      message: "Gmail Watch setup successfully",
      data: {
        historyId: watchResponse.historyId,
        expiration: expirationDate.toISOString(),
        daysUntilExpiration,
        topicName,
        labelIds
      }
    });
    
  } catch (error) {
    console.error("Gmail Watch setup error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to setup Gmail Watch"
      },
      { status: 500 }
    );
  }
}
