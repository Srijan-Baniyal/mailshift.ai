import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getQueueStats } from "@/lib/queue/email-sync-queue";
import { getWatchRenewalStatus } from "@/lib/scheduler/watch-renewal-scheduler";

/**
 * GET /api/queue/stats - Get queue statistics and health
 */
export async function GET() {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    
    // Get queue stats
    const queueStats = await getQueueStats();
    
    // Get watch renewal status
    let watchStatus: any[] = [];
    try {
      watchStatus = await getWatchRenewalStatus();
    } catch (error) {
      console.error("Failed to get watch renewal status:", error);
      watchStatus = [];
    }
    
    return NextResponse.json({
      success: true,
      data: {
        queues: queueStats,
        watches: watchStatus,
        timestamp: new Date().toISOString()
      }
    });
    
  } catch (error) {
    console.error("Queue stats error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to get queue stats"
      },
      { status: 500 }
    );
  }
}
