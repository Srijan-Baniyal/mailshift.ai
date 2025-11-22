import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getRelatedEntities } from "@/lib/knowledge-graph/neo4j-graph-service";
import { db } from "@/database/client";
import { emailAccounts } from "@/database/schema";
import { eq } from "drizzle-orm";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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
    
    // Await params (Next.js 15+ change)
    const { id: entityId } = await params;

    // Get related entities
    const relatedEntities = await getRelatedEntities(entityId, accountId);

    return NextResponse.json({
      success: true,
      data: {
        entityId,
        related: relatedEntities,
        count: relatedEntities.length
      }
    });
  } catch (error) {
    console.error("Error fetching related entities:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to fetch related entities"
      },
      { status: 500 }
    );
  }
}
