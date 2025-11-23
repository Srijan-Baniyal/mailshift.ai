import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/database";
import { emailAccounts, emailMessages } from "@/database/schema";
import { eq, desc } from "drizzle-orm";

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    // Check if entity extraction is enabled
    if (process.env.ENABLE_ENTITY_EXTRACTION !== 'true') {
      return NextResponse.json(
        { error: "Entity extraction is not enabled. Set ENABLE_ENTITY_EXTRACTION=true in .env" },
        { status: 400 }
      );
    }

    // Get user's account ID
    const accounts = await db
      .select()
      .from(emailAccounts)
      .where(eq(emailAccounts.clerkUserId, userId))
      .limit(1);

    if (accounts.length === 0) {
      return NextResponse.json({ error: "No email account found" }, { status: 404 });
    }

    const accountId = accounts[0].id;
    
    // Get query parameters
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '100');
    const messageId = searchParams.get('messageId');

    // Dynamic import to avoid bundling Bull in serverless
    const { addEntityExtractionJob } = await import("@/lib/queue/email-sync-queue");

    let jobsQueued = 0;

    if (messageId) {
      // Extract single message
      const message = await db
        .select()
        .from(emailMessages)
        .where(eq(emailMessages.id, parseInt(messageId)))
        .limit(1);

      if (message.length === 0) {
        return NextResponse.json({ error: "Message not found" }, { status: 404 });
      }

      if (message[0].accountId !== accountId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
      }

      await addEntityExtractionJob({
        messageId: parseInt(messageId),
        accountId,
        userId
      });

      jobsQueued = 1;
    } else {
      // Batch extract recent messages
      const messages = await db
        .select({ id: emailMessages.id })
        .from(emailMessages)
        .where(eq(emailMessages.accountId, accountId))
        .orderBy(desc(emailMessages.dateSent))
        .limit(limit);

      // Queue extraction jobs for each message
      for (const message of messages) {
        await addEntityExtractionJob({
          messageId: message.id,
          accountId,
          userId
        });
        jobsQueued++;
      }
    }

    return NextResponse.json({
      success: true,
      message: `Queued ${jobsQueued} entity extraction job(s)`,
      jobsQueued
    });
  } catch (error) {
    console.error("Error queueing entity extraction:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to queue entity extraction"
      },
      { status: 500 }
    );
  }
}
