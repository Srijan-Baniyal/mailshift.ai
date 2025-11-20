import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getCommunicationNetwork } from "@/lib/knowledge-graph/neo4j-graph-service";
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
    const { searchParams } = new URL(request.url);
    
    const email = searchParams.get('email');
    
    if (!email) {
      return NextResponse.json(
        { error: "Email parameter is required" },
        { status: 400 }
      );
    }

    // Get communication network for the email
    const network = await getCommunicationNetwork(email, accountId);

    return NextResponse.json({
      success: true,
      data: {
        email,
        network,
        connections: network.length
      }
    });
  } catch (error) {
    console.error("Error fetching communication network:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to fetch communication network"
      },
      { status: 500 }
    );
  }
}
