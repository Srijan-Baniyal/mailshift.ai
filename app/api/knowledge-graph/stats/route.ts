import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getGraphStats } from "@/lib/knowledge-graph/neo4j-graph-service";
import { db } from "@/database";
import { emailAccounts } from "@/database/schema";
import { eq } from "drizzle-orm";

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    // Get user's account ID
    const accounts = await db
      .select()
      .from(emailAccounts)
      .where(eq(emailAccounts.clerkUserId, userId))
      .limit(1);

    if (accounts.length === 0) {
      return NextResponse.json({ error: "No email account found" }, { status: 404 });
    }

    const accountId = accounts[0].id;

    // Get graph statistics
    const stats = await getGraphStats(accountId);

    return NextResponse.json({
      success: true,
      data: {
        accountId,
        stats
      }
    });
  } catch (error) {
    console.error("Error fetching graph stats:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to fetch graph statistics"
      },
      { status: 500 }
    );
  }
}
