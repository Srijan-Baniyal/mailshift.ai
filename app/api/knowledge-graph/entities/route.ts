import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getEntitiesForAccount, searchEntities } from "@/lib/knowledge-graph/neo4j-graph-service";
import { db } from "@/database/client";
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
    
    const entityType = searchParams.get('type') || undefined;
    const searchQuery = searchParams.get('q') || undefined;
    const limit = parseInt(searchParams.get('limit') || '50');

    let entities;
    
    if (searchQuery) {
      // Search entities by name
      entities = await searchEntities(accountId, searchQuery, entityType, limit);
    } else {
      // List all entities of a type
      entities = await getEntitiesForAccount(accountId, entityType, limit);
    }

    return NextResponse.json({
      success: true,
      data: {
        entities,
        count: entities.length,
        accountId
      }
    });
  } catch (error) {
    console.error("Error fetching entities:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to fetch entities"
      },
      { status: 500 }
    );
  }
}
