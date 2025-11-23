import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";

/**
 * GET /api/queue/stats - Get queue statistics and health
 * 
 * Note: Bull queues only work when running with a separate worker.
 * On Vercel serverless, this returns a graceful message.
 */
export async function GET() {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    
    // Check if queue system is available (only in worker environments, not serverless)
    const isQueueAvailable = process.env.REDIS_HOST && process.env.NODE_ENV !== 'production';
    
    if (!isQueueAvailable) {
      return NextResponse.json({
        success: true,
        data: {
          message: "Queue system runs on separate worker. Stats not available in serverless environment.",
          queues: {
            emailSync: { waiting: 0, active: 0, completed: 0, failed: 0 },
            watchRenewal: { waiting: 0, active: 0 },
            entityExtraction: { waiting: 0, active: 0, completed: 0, failed: 0 }
          },
          watches: [],
          timestamp: new Date().toISOString()
        }
      });
    }
    
    try {
      // Dynamic import - only loads if available
      const { getQueueStats } = await import("@/lib/queue/email-sync-queue");
      const { getWatchRenewalStatus } = await import("@/lib/scheduler/watch-renewal-scheduler");
      
      const queueStats = await getQueueStats();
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
    } catch (importError) {
      // Queue system not available
      return NextResponse.json({
        success: true,
        data: {
          message: "Queue system not available in this environment",
          queues: {
            emailSync: { waiting: 0, active: 0, completed: 0, failed: 0 },
            watchRenewal: { waiting: 0, active: 0 },
            entityExtraction: { waiting: 0, active: 0, completed: 0, failed: 0 }
          },
          watches: [],
          timestamp: new Date().toISOString()
        }
      });
    }
    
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
