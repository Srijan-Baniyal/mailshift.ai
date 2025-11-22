import { NextResponse } from 'next/server';
import { executeReadQuery } from '@/database/neo4j-client';
import { db } from '@/database/client';
import { emailMessages } from '@/database/schema';
import { sql } from 'drizzle-orm';

/**
 * GET /api/knowledge-graph/status
 * Returns status of knowledge graph and entity extraction
 */
export async function GET() {
  try {
    // Check Neo4j entity count
    const entityCountResults = await executeReadQuery<{ count: number }>(`
      MATCH (e:Entity)
      RETURN count(e) as count
    `, {});

    const entityCount = entityCountResults[0]?.count || 0;

    // Check relationship count
    const relationshipCountResults = await executeReadQuery<{ count: number }>(`
      MATCH ()-[r]->()
      RETURN count(r) as count
    `, {});

    const relationshipCount = relationshipCountResults[0]?.count || 0;

    // Check emails with embeddings
    const embeddingResults = await db
      .select({
        total: sql<number>`count(*)`,
        withEmbeddings: sql<number>`count(embedding)`,
      })
      .from(emailMessages);

    const emailStats = embeddingResults[0];

    return NextResponse.json({
      success: true,
      data: {
        neo4j: {
          connected: true,
          entityCount,
          relationshipCount,
        },
        embeddings: {
          totalEmails: emailStats?.total || 0,
          withEmbeddings: emailStats?.withEmbeddings || 0,
          coverage: emailStats?.total 
            ? Math.round((emailStats.withEmbeddings / emailStats.total) * 100) 
            : 0,
        },
        status: entityCount > 0 
          ? 'ready' 
          : emailStats?.total > 0 
          ? 'processing' 
          : 'waiting_for_sync',
      },
    });
  } catch (error) {
    console.error('Error checking knowledge graph status:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        data: {
          neo4j: { connected: false },
          status: 'error',
        },
      },
      { status: 500 }
    );
  }
}
