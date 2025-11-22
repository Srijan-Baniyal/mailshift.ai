import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { getRelatedEntities } from '@/lib/knowledge-graph/neo4j-graph-service';
import { applyRateLimit, rateLimiters, getRateLimitIdentifier } from '@/lib/security/rate-limit';
import { db } from '@/database/client';
import { emailAccounts, emailMessages } from '@/database/schema';
import { eq, and, sql } from 'drizzle-orm';
import { executeReadQuery } from '@/database/neo4j-client';

/**
 * GET /api/graph-rag/entities/[id] - Get entity details with relationships
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Authenticate user
    const { userId: clerkUserId } = await auth();
    
    if (!clerkUserId) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Apply rate limiting
    const identifier = getRateLimitIdentifier(request, clerkUserId);
    const rateLimitResult = await applyRateLimit(
      rateLimiters?.emailRead ?? null,
      identifier
    );

    if (!rateLimitResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Too many requests',
          retryAfter: Math.ceil((rateLimitResult.reset - Date.now()) / 1000),
        },
        { status: 429 }
      );
    }

    // Get user's email account
    const accounts = await db
      .select()
      .from(emailAccounts)
      .where(eq(emailAccounts.clerkUserId, clerkUserId))
      .limit(1);

    if (accounts.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No email account found for user' },
        { status: 404 }
      );
    }

    const account = accounts[0];
    
    // Await params (Next.js 15+ change)
    const { id: entityId } = await params;

    // Fetch entity details from Neo4j
    const entityQuery = `
      MATCH (e:Entity {id: $entityId, accountId: $accountId})
      RETURN e
    `;

    const entityResults = await executeReadQuery(entityQuery, {
      entityId,
      accountId: account.id,
    });

    if (entityResults.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Entity not found' },
        { status: 404 }
      );
    }

    const entity = entityResults[0].e.properties;

    // Get related entities
    const relatedEntities = await getRelatedEntities(entityId, account.id);

    // Get recent email mentions
    const mentionsQuery = `
      MATCH (e:Entity {id: $entityId})-[r:MENTIONED_IN]->(email:Email)
      WHERE email.accountId = $accountId
      RETURN email.messageId as messageId, email.subject as subject, 
             email.dateSent as dateSent, r.relevance as relevance
      ORDER BY email.dateSent DESC
      LIMIT 10
    `;

    const mentionsResults = await executeReadQuery(mentionsQuery, {
      entityId,
      accountId: account.id,
    });

    const mentions = mentionsResults.map(r => ({
      messageId: r.messageId,
      subject: r.subject,
      date: r.dateSent,
      relevance: r.relevance || 0.5,
    }));

    // If entity is a person, get communication patterns
    let communicationPatterns;
    if (entity.type === 'person' && entity.email) {
      const patternsQuery = `
        MATCH (p:Person {id: $entityId})-[r:COMMUNICATES_WITH]-(other:Person)
        WHERE p.accountId = $accountId
        RETURN other.name as name, other.email as email, 
               r.interactionCount as count
        ORDER BY r.interactionCount DESC
        LIMIT 5
      `;

      const patternsResults = await executeReadQuery(patternsQuery, {
        entityId,
        accountId: account.id,
      });

      const totalQuery = `
        MATCH (p:Person {id: $entityId})-[r:COMMUNICATES_WITH]-()
        WHERE p.accountId = $accountId
        RETURN sum(r.interactionCount) as total, max(r.lastSeen) as lastSeen
      `;

      const totalResults = await executeReadQuery(totalQuery, {
        entityId,
        accountId: account.id,
      });

      communicationPatterns = {
        totalInteractions: totalResults[0]?.total || 0,
        lastInteraction: totalResults[0]?.lastSeen || null,
        topContacts: patternsResults.map(r => ({
          name: r.name,
          email: r.email,
          count: r.count,
        })),
      };
    }

    return NextResponse.json({
      success: true,
      data: {
        ...entity,
        relatedEntities: relatedEntities.map(rel => ({
          entity: rel.entity,
          relationshipType: rel.relationship.type,
          strength: rel.relationship.strength,
        })),
        recentMentions: mentions,
        communicationPatterns,
      },
    });
  } catch (error) {
    console.error('Error fetching entity details:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
