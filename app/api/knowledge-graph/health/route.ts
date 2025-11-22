import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getNeo4jDriver, initializeNeo4jSchema } from "@/database/neo4j-client";

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    const driver = getNeo4jDriver();
    
    // Test connection with a simple query
    const session = driver.session();
    try {
      const result = await session.run("RETURN 1 AS test");
      const isConnected = result.records.length > 0;

      return NextResponse.json({
        success: true,
        data: {
          connected: isConnected,
          neo4jVersion: result.summary.server?.protocolVersion || "unknown"
        }
      });
    } finally {
      await session.close();
    }
  } catch (error) {
    console.error("Neo4j health check failed:", error);
    return NextResponse.json(
      {
        success: false,
        connected: false,
        error: error instanceof Error ? error.message : "Connection failed"
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    // Initialize Neo4j schema (constraints and indexes)
    await initializeNeo4jSchema();

    return NextResponse.json({
      success: true,
      message: "Neo4j schema initialized successfully"
    });
  } catch (error) {
    console.error("Neo4j schema initialization failed:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Schema initialization failed"
      },
      { status: 500 }
    );
  }
}
