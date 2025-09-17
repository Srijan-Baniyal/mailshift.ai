import { NextRequest, NextResponse } from "next/server";
import { gmailApi } from "@/lib/EmailUtilities/server-api-client";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const messageId = searchParams.get('messageId');
    const attachmentId = searchParams.get('attachmentId');

    if (!messageId || !attachmentId) {
      return NextResponse.json(
        { 
          success: false, 
          error: "Missing messageId or attachmentId parameter" 
        },
        { status: 400 }
      );
    }

    const attachmentData = await gmailApi.getAttachment(messageId, attachmentId);
    
    return NextResponse.json({ 
      success: true, 
      data: attachmentData 
    });
  } catch (error) {
    console.error("Error getting attachment:", error);
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : "Unknown error" 
      },
      { status: 500 }
    );
  }
}
