import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/database/client';
import { emailAccounts, emailMessages } from '@/database/schema';
import { eq, and, isNull } from 'drizzle-orm';

/**
 * POST /api/knowledge-graph/auto-extract
 * Automatically queues entity extraction for emails that don't have entities yet
 * Called when user visits dashboard
 */
export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    // Get user's account
    const accounts = await db
      .select()
      .from(emailAccounts)
      .where(eq(emailAccounts.clerkUserId, userId))
      .limit(1);

    if (accounts.length === 0) {
      return NextResponse.json({ 
        success: false, 
        message: 'No account found' 
      });
    }

    const account = accounts[0];

    // Find emails without entity extraction
    const unprocessedMessages = await db
      .select({ id: emailMessages.id })
      .from(emailMessages)
      .where(
        and(
          eq(emailMessages.accountId, account.id),
          eq(emailMessages.processingStatus, 'pending')
        )
      )
      .limit(100); // Process 100 at a time

    if (unprocessedMessages.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'All emails already processed',
        queued: 0,
      });
    }

    // Dynamic import to avoid bundling Bull in serverless
    const { addEntityExtractionJob } = await import('@/lib/queue/email-sync-queue');

    // Queue entity extraction jobs
    let queued = 0;
    for (const message of unprocessedMessages) {
      try {
        await addEntityExtractionJob({
          messageId: message.id,
          accountId: account.id,
          userId,
        });
        queued++;
      } catch (error) {
        console.error(`Failed to queue extraction for message ${message.id}:`, error);
      }
    }

    return NextResponse.json({
      success: true,
      message: `Queued ${queued} emails for entity extraction`,
      queued,
      remaining: unprocessedMessages.length - queued,
    });
  } catch (error) {
    console.error('Auto-extract error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
