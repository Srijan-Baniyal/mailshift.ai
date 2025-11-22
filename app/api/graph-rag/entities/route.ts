import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { getEntitiesForAccount, searchEntities } from '@/lib/knowledge-graph/neo4j-graph-service';
import { applyRateLimit, rateLimiters, getRateLimitIdentifier } from '@/lib/security/rate-limit';
import { db } from '@/database/client';
import { emailAccounts } from '@/database/schema';
import { eq } from 'drizzle-orm';
import { EntityFilterOptions, EntityType } from '@/types/graph-rag';

/**
 * GET /api/graph-rag/entities - List entities with filters
 * 
 * Query params:
 * - type: EntityType (person, organization, topic, etc.)
 * - search: string (search by name)
 * - minConfidence: number (0-1)
 * - minMentions: number
 * - page: number (default: 1)
 * - limit: number (default: 20, max: 100)
 */
export async function GET(request: NextRequest) {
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
      rateLimiters?.emailRead ?? null, // 300/min - permissive for reads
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

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const type = searchParams.get('type') as EntityType | null;
    const search = searchParams.get('search');
    const minConfidence = parseFloat(searchParams.get('minConfidence') || '0');
    const minMentions = parseInt(searchParams.get('minMentions') || '0');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100);

    // Fetch entities
    let entities;
    if (search) {
      // Search by name
      entities = await searchEntities(
        account.id,
        search,
        type || undefined,
        limit
      );
    } else {
      // List all entities of type
      entities = await getEntitiesForAccount(
        account.id,
        type || undefined,
        limit
      );
    }

    // Filter by confidence and mentions
    const filtered = entities.filter(entity => {
      const meetsConfidence = entity.confidence >= minConfidence;
      const meetsMentions = (entity.mentionCount || 0) >= minMentions;
      return meetsConfidence && meetsMentions;
    });

    // Simple pagination (since Neo4j already limits)
    const startIndex = (page - 1) * limit;
    const paginatedEntities = filtered.slice(startIndex, startIndex + limit);

    return NextResponse.json({
      success: true,
      data: {
        entities: paginatedEntities,
        total: filtered.length,
        page,
        limit,
        hasMore: filtered.length > startIndex + limit,
      },
    });
  } catch (error) {
    console.error('Error fetching entities:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
