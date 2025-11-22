import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { applyRateLimit, rateLimiters, getRateLimitIdentifier } from '@/lib/security/rate-limit';
import { db } from '@/database/client';
import { emailAccounts } from '@/database/schema';
import { eq } from 'drizzle-orm';
import { executeReadQuery } from '@/database/neo4j-client';
import { GraphNetworkData, GraphNode, GraphEdge, EntityType } from '@/types/graph-rag';
import neo4j from 'neo4j-driver';

/**
 * GET /api/graph-rag/network - Get network data for graph visualization
 * 
 * Query params:
 * - entityId: string (optional - center the graph on this entity)
 * - depth: number (1-3, default: 2 - how many hops from center)
 * - minStrength: number (0-1, default: 0.1 - minimum relationship strength)
 * - types: EntityType[] (filter by entity types)
 * - limit: number (max nodes, default: 50, max: 200)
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

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const entityId = searchParams.get('entityId');
    const depth = Math.min(parseInt(searchParams.get('depth') || '2'), 3);
    const minStrength = parseFloat(searchParams.get('minStrength') || '0.1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 200);
    const types = searchParams.get('types')?.split(',') as EntityType[] | undefined;

    // Ensure limit is an integer for Neo4j
    const intLimit = Math.floor(limit);

    let networkData: GraphNetworkData;

    if (entityId) {
      // Get network centered on specific entity
      networkData = await getCenteredNetwork(
        account.id,
        entityId,
        depth,
        minStrength,
        intLimit,
        types
      );
    } else {
      // Get general network overview
      networkData = await getGeneralNetwork(
        account.id,
        minStrength,
        intLimit,
        types
      );
    }

    return NextResponse.json({
      success: true,
      data: networkData,
    });
  } catch (error) {
    console.error('Error fetching network data:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

/**
 * Convert Neo4j values to JavaScript primitives
 * Handles Neo4j Integer objects and BigInt values
 */
function convertNeo4jValue(value: any): any {
  if (value === null || value === undefined) {
    return value;
  }
  
  // Handle Neo4j Integer objects
  if (neo4j.isInt(value)) {
    return value.toNumber();
  }
  
  // Handle BigInt
  if (typeof value === 'bigint') {
    return Number(value);
  }
  
  // Handle arrays
  if (Array.isArray(value)) {
    return value.map(convertNeo4jValue);
  }
  
  // Handle objects
  if (typeof value === 'object') {
    const converted: Record<string, any> = {};
    for (const [key, val] of Object.entries(value)) {
      converted[key] = convertNeo4jValue(val);
    }
    return converted;
  }
  
  return value;
}

/**
 * Get network centered on a specific entity
 */
async function getCenteredNetwork(
  accountId: number,
  entityId: string,
  depth: number,
  minStrength: number,
  limit: number,
  types?: EntityType[]
): Promise<GraphNetworkData> {
  const typeFilter = types && types.length > 0 
    ? `AND e.type IN [${types.map(t => `'${t}'`).join(', ')}]`
    : '';

  // Query for nodes within depth hops of center entity
  const nodesQuery = `
    MATCH path = (center:Entity {id: $entityId, accountId: $accountId})-[*1..${depth}]-(e:Entity)
    WHERE e.accountId = $accountId ${typeFilter}
    WITH DISTINCT e
    RETURN e.id as id, e.name as label, e.type as type, 
           e.confidence as confidence, e.mentionCount as mentionCount,
           e.email as email, e.domain as domain
    LIMIT $limit
  `;

  const nodesResults = await executeReadQuery(nodesQuery, {
    entityId,
    accountId,
    limit: neo4j.int(limit),
  });

  // Also include the center node
  const centerQuery = `
    MATCH (e:Entity {id: $entityId, accountId: $accountId})
    RETURN e.id as id, e.name as label, e.type as type,
           e.confidence as confidence, e.mentionCount as mentionCount,
           e.email as email, e.domain as domain
  `;

  const centerResults = await executeReadQuery(centerQuery, {
    entityId,
    accountId,
  });

  const allNodes = [...centerResults, ...nodesResults];
  const nodeIds = allNodes.map(n => n.id);

  // Get relationships between these nodes
  const edgesQuery = `
    MATCH (e1:Entity)-[r]-(e2:Entity)
    WHERE e1.id IN $nodeIds AND e2.id IN $nodeIds
      AND e1.accountId = $accountId AND e2.accountId = $accountId
      AND (
        (type(r) = 'COMMUNICATES_WITH' AND r.strength >= $minStrength)
        OR (type(r) = 'CO_OCCURS_WITH' AND r.strength >= $minStrength)
      )
    RETURN DISTINCT e1.id as source, e2.id as target, type(r) as type,
           r.strength as weight
  `;

  const edgesResults = await executeReadQuery(edgesQuery, {
    nodeIds,
    accountId,
    minStrength,
  });

  // Format nodes and edges - convert Neo4j values to JS primitives
  const nodes: GraphNode[] = allNodes.map(n => {
    const mentionCount = convertNeo4jValue(n.mentionCount);
    const confidence = convertNeo4jValue(n.confidence);
    
    return {
      id: n.id,
      label: n.label,
      type: n.type as EntityType,
      size: Math.log(mentionCount + 1) * 10 + 15, // Size based on mentions
      color: getEntityColor(n.type),
      properties: {
        confidence,
        mentionCount,
        email: n.email,
        domain: n.domain,
      },
    };
  });

  const edges: GraphEdge[] = edgesResults.map((e, idx) => ({
    id: `edge-${idx}`,
    source: e.source,
    target: e.target,
    type: e.type,
    weight: convertNeo4jValue(e.weight),
    label: e.type === 'COMMUNICATES_WITH' ? 'communicates' : 'co-occurs',
  }));

  return {
    nodes,
    edges,
    metadata: {
      totalNodes: nodes.length,
      totalEdges: edges.length,
      centerNodeId: entityId,
    },
  };
}

/**
 * Get general network overview (most connected entities)
 */
async function getGeneralNetwork(
  accountId: number,
  minStrength: number,
  limit: number,
  types?: EntityType[]
): Promise<GraphNetworkData> {
  const typeFilter = types && types.length > 0 
    ? `AND e.type IN [${types.map(t => `'${t}'`).join(', ')}]`
    : '';

  // Get most connected entities
  const nodesQuery = `
    MATCH (e:Entity)-[r]-()
    WHERE e.accountId = $accountId ${typeFilter}
    WITH e, count(r) as connections
    ORDER BY connections DESC
    LIMIT $limit
    RETURN e.id as id, e.name as label, e.type as type,
           e.confidence as confidence, e.mentionCount as mentionCount,
           e.email as email, e.domain as domain, connections
  `;

  const nodesResults = await executeReadQuery(nodesQuery, {
    accountId,
    limit: neo4j.int(limit),
  });

  const nodeIds = nodesResults.map(n => n.id);

  // Get relationships between these nodes
  const edgesQuery = `
    MATCH (e1:Entity)-[r]-(e2:Entity)
    WHERE e1.id IN $nodeIds AND e2.id IN $nodeIds
      AND e1.accountId = $accountId
      AND (
        (type(r) = 'COMMUNICATES_WITH' AND r.strength >= $minStrength)
        OR (type(r) = 'CO_OCCURS_WITH' AND r.strength >= $minStrength)
      )
    RETURN DISTINCT e1.id as source, e2.id as target, type(r) as type,
           r.strength as weight
  `;

  const edgesResults = await executeReadQuery(edgesQuery, {
    nodeIds,
    accountId,
    minStrength,
  });

  // Format nodes and edges - convert Neo4j values to JS primitives
  const nodes: GraphNode[] = nodesResults.map(n => {
    const connections = convertNeo4jValue(n.connections);
    const mentionCount = convertNeo4jValue(n.mentionCount);
    const confidence = convertNeo4jValue(n.confidence);
    
    return {
      id: n.id,
      label: n.label,
      type: n.type as EntityType,
      size: Math.log(connections + 1) * 10 + 15,
      color: getEntityColor(n.type),
      properties: {
        confidence,
        mentionCount,
        email: n.email,
        domain: n.domain,
        connections,
      },
    };
  });

  const edges: GraphEdge[] = edgesResults.map((e, idx) => ({
    id: `edge-${idx}`,
    source: e.source,
    target: e.target,
    type: e.type,
    weight: convertNeo4jValue(e.weight),
    label: e.type === 'COMMUNICATES_WITH' ? 'communicates' : 'co-occurs',
  }));

  return {
    nodes,
    edges,
    metadata: {
      totalNodes: nodes.length,
      totalEdges: edges.length,
    },
  };
}

/**
 * Get color for entity type
 */
function getEntityColor(type: string): string {
  const colorMap: Record<string, string> = {
    person: '#3b82f6', // blue
    organization: '#8b5cf6', // purple
    topic: '#10b981', // green
    project: '#f59e0b', // amber
    location: '#ef4444', // red
    event: '#ec4899', // pink
  };

  return colorMap[type] || '#6b7280'; // gray as default
}
