import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { gmailWatchAPI } from "@/lib/EmailUtilities/gmail-watch-api";
import { EmailSyncEngine } from "@/lib/EmailUtilities/email-sync-engine";

/**
 * POST /api/gmail-watch/setup - Setup Gmail Watch API
 */
export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const body = await request.json();
    const { topicName, labelIds, labelFilterAction } = body;

    if (!topicName) {
      return NextResponse.json(
        { error: "topicName is required" }, 
        { status: 400 }
      );
    }

    const watchResponse = await gmailWatchAPI.setupWatch({
      topicName,
      labelIds,
      labelFilterAction
    });

    return NextResponse.json({
      success: true,
      data: watchResponse
    });

  } catch (error) {
    console.error("Gmail Watch setup error:", error);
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
 * GET /api/gmail-watch/status - Get Gmail Watch status
 */
export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const watchStatus = await gmailWatchAPI.getWatchStatus();

    return NextResponse.json({
      success: true,
      data: watchStatus
    });

  } catch (error) {
    console.error("Gmail Watch status error:", error);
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
 * DELETE /api/gmail-watch - Stop Gmail Watch
 */
export async function DELETE() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    await gmailWatchAPI.stopWatch();

    return NextResponse.json({
      success: true,
      message: "Gmail Watch stopped successfully"
    });

  } catch (error) {
    console.error("Gmail Watch stop error:", error);
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : "Unknown error" 
      }, 
      { status: 500 }
    );
  }
}
