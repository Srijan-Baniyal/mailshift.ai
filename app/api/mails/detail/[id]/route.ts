import { NextRequest, NextResponse } from "next/server";
import { gmailApi } from "@/lib/EmailUtilities/server-api-client";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { searchParams } = new URL(request.url);
    const format = searchParams.get('format') || 'full';
    const { id } = await params;
    const data = await gmailApi.getMessage(id, format);
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("Error getting full message:", error);
    return NextResponse.json(
      { 
        success: false, 
        data: null,
        error: error instanceof Error ? error.message : "Unknown error" 
      },
      { status: 500 }
    );
  }
}
