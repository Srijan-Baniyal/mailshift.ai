import { NextResponse } from "next/server";
import { gmailApi } from "@/lib/EmailUtilities/server-api-client";

export async function GET() {
  try {
    const today = new Date();
    const dailyStats = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      const queryDate = `${year}/${month}/${day}`;
      
      const query = `after:${queryDate} before:${year}/${month}/${String(date.getDate() + 1).padStart(2, "0")}`;
      const messagesData = await gmailApi.getMessages(query);
      
      dailyStats.push({
        date: date.toISOString().split("T")[0],
        count: messagesData.resultSizeEstimate || 0,
      });
    }

    return NextResponse.json(dailyStats);
  } catch (error) {
    console.error("Error getting daily Gmail stats:", error);
    return NextResponse.json(
      { 
        error: error instanceof Error ? error.message : "Unknown error" 
      }, 
      { status: 500 }
    );
  }
}