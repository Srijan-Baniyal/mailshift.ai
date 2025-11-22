import { NextRequest, NextResponse } from "next/server";
import { EmailSyncEngine } from "@/lib/EmailUtilities/email-sync-engine";
import { db } from "@/database/client";
import { emailAccounts } from "@/database/schema";
import { eq } from "drizzle-orm";
import { verifyWebhook } from "@/lib/security/webhook-verification";
import { applyRateLimit, rateLimiters, getRateLimitIdentifier } from "@/lib/security/rate-limit";

/**
 * POST /api/gmail-webhook - Handle Gmail Watch notifications
 */
export async function POST(request: NextRequest) {
  try {
    // Apply rate limiting to prevent abuse
    const identifier = getRateLimitIdentifier(request);
    const rateLimitResult = await applyRateLimit(rateLimiters?.webhook ?? null, identifier);
    
    if (!rateLimitResult.success) {
      console.warn(`Rate limit exceeded for webhook from ${identifier}`);
      return NextResponse.json(
        { 
          error: "Too many requests",
          retryAfter: Math.ceil((rateLimitResult.reset - Date.now()) / 1000)
        }, 
        { status: 429 }
      );
    }

    // Get headers for verification
    const signature = request.headers.get('x-goog-signature');
    const timestamp = request.headers.get('x-goog-timestamp');
    
    if (!signature || !timestamp) {
      console.error("Missing required headers for Gmail webhook");
      return NextResponse.json({ error: "Missing required headers" }, { status: 400 });
    }

    const body = await request.text();
    
    // Verify webhook signature and timestamp
    const webhookSecret = process.env.WEBHOOK_SECRET || '';
    const verification = verifyWebhook(body, signature, timestamp, webhookSecret);
    
    if (!verification.valid) {
      console.error(`Webhook verification failed: ${verification.reason}`);
      return NextResponse.json(
        { error: "Webhook verification failed", reason: verification.reason },
        { status: 401 }
      );
    }
    
    try {
      // Parse the Pub/Sub message
      const pubsubMessage = JSON.parse(body);
      
      if (!pubsubMessage.message) {
        console.error("Invalid Pub/Sub message format");
        return NextResponse.json({ error: "Invalid message format" }, { status: 400 });
      }

      // Decode the base64 message data
      const messageData = JSON.parse(
        Buffer.from(pubsubMessage.message.data, 'base64').toString('utf-8')
      );

      console.log("Gmail webhook received:", messageData);

      // Extract user info from the notification
      const { emailAddress, historyId } = messageData;
      
      if (!emailAddress || !historyId) {
        console.error("Missing emailAddress or historyId in notification");
        return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
      }

      // Find the user account by email address
      const accounts = await db.select().from(emailAccounts)
        .where(eq(emailAccounts.emailAddress, emailAddress))
        .limit(1);

      if (accounts.length === 0) {
        console.error(`No account found for email: ${emailAddress}`);
        return NextResponse.json({ error: "Account not found" }, { status: 404 });
      }

      const account = accounts[0];

      // Add sync job to queue for background processing
      const { addSyncJob } = await import('@/lib/queue/email-sync-queue');
      
      const job = await addSyncJob({
        userId: account.clerkUserId,
        accountId: account.id,
        syncType: 'incremental',
        historyId: historyId
      }, 1); // High priority for webhook-triggered syncs
      
      console.log(`Queued incremental sync job ${job.id} for account ${account.id}`);

      return NextResponse.json({ 
        success: true, 
        message: "Webhook processed successfully",
        jobId: job.id
      });

    } catch (parseError) {
      console.error("Error parsing webhook data:", parseError);
      return NextResponse.json({ error: "Invalid JSON data" }, { status: 400 });
    }

  } catch (error) {
    console.error("Gmail webhook error:", error);
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : "Unknown error" 
      }, 
      { status: 500 }
    );
  }
}

/**
 * GET /api/gmail-webhook - Health check endpoint
 */
export async function GET() {
  return NextResponse.json({ 
    success: true, 
    message: "Gmail webhook endpoint is healthy" 
  });
}
