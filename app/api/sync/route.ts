import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { EmailSyncEngine } from "@/lib/EmailUtilities/email-sync-engine";
import { gmailWatchAPI } from "@/lib/EmailUtilities/gmail-watch-api";
import { applyRateLimit, rateLimiters, getRateLimitIdentifier } from "@/lib/security/rate-limit";

/**
 * POST /api/sync/emails - Trigger email sync
 */
export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const body = await request.json();
    const { syncType = "incremental", maxThreads = 100 } = body;
    
    // Apply rate limiting based on sync type
    const ratelimiter = syncType === "full" ? (rateLimiters?.syncFull ?? null) : (rateLimiters?.syncIncremental ?? null);
    const identifier = getRateLimitIdentifier(request, userId);
    const rateLimitResult = await applyRateLimit(ratelimiter, identifier);
    
    if (!rateLimitResult.success) {
      return NextResponse.json(
        { 
          success: false,
          error: "Rate limit exceeded",
          message: `Too many ${syncType} sync requests. Please try again later.`,
          retryAfter: Math.ceil((rateLimitResult.reset - Date.now()) / 1000)
        },
        { 
          status: 429,
          headers: {
            'X-RateLimit-Limit': rateLimitResult.limit.toString(),
            'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
            'X-RateLimit-Reset': new Date(rateLimitResult.reset).toISOString(),
          }
        }
      );
    }

    const syncEngine = await EmailSyncEngine.createForCurrentUser();
    
    let result;
    if (syncType === "full") {
      result = await syncEngine.performFullSync(maxThreads);
    } else {
      result = await syncEngine.performIncrementalSync();
    }

    return NextResponse.json({
      success: result.success,
      data: {
        threadsProcessed: result.threadsProcessed,
        messagesProcessed: result.messagesProcessed,
        errors: result.errors,
        duration: result.duration
      }
    });

  } catch (error) {
    console.error("Sync error:", error);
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
 * GET /api/sync/status - Get sync status
 */
export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const syncEngine = await EmailSyncEngine.createForCurrentUser();
    const account = await syncEngine.getAccount();

    return NextResponse.json({
      success: true,
      data: {
        syncStatus: account.syncStatus,
        lastSyncAt: account.lastIncrementalSyncAt,
        lastFullSyncAt: account.lastFullSyncAt,
        lastHistoryId: account.lastHistoryId,
        totalThreads: account.totalThreads || 0,
        totalMessages: account.totalMessages || 0,
        storageUsedMb: account.storageUsedMb || 0
      }
    });

  } catch (error) {
    console.error("Status error:", error);
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : "Unknown error" 
      }, 
      { status: 500 }
    );
  }
}
