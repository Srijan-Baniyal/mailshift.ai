import { NextRequest, NextResponse } from "next/server";
import { gmailApi } from "@/lib/EmailUtilities/server-api-client";
import { z } from "zod";

const markReadSchema = z.object({
  messageIds: z.array(z.string()).optional(),
  threadId: z.string().optional(),
}).refine(
  (data) => data.messageIds || data.threadId,
  {
    message: "Either messageIds or threadId must be provided",
  }
);

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = markReadSchema.parse(body);
    
    let result;
    
    if (validatedData.threadId) {
      // Mark entire thread as read
      result = await gmailApi.markThreadAsRead(validatedData.threadId);
    } else if (validatedData.messageIds) {
      // Mark specific messages as read
      result = await gmailApi.markAsRead(validatedData.messageIds);
    }
    
    return NextResponse.json({ 
      success: true, 
      data: result,
      message: `Successfully marked as read` 
    });
  } catch (error) {
    console.error("Error marking as read:", error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Invalid request data',
          details: error.issues 
        },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : "Unknown error" 
      },
      { status: 500 }
    );
  }
}
