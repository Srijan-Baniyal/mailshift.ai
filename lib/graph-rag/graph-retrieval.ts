import { executeReadQuery } from '@/database/neo4j-client';
import { extractEntities } from '@/lib/knowledge-graph/entity-extractor';

/**
 * Graph Retrieval Service for Phase 4: Graph RAG
 * 
 * Extracts relevant subgraphs from Neo4j based on query entities.
 * Supports entity expansion, relationship traversal, and relevance ranking.
 */

export interface GraphEntity {
  id: string;
  type: string;
  name: string;
  normalizedName: string;
  confidence: number;
  mentionCount: number;
  metadata: Record<string, any>;
  accountId: number;
  // Person-specific properties
  email?: string;
  // Organization-specific properties
  domain?: string;
}

export interface GraphRelationship {
  type: string;
  strength: number;
  sourceId: string;
  targetId: string;
  // Additional properties for compatibility
  fromEntity?: string;
  toEntity?: string;
}

export interface GraphRetrievalResult {
  entities: GraphEntity[];
  relationships: GraphRelationship[];
  emailIds: number[];
  relevanceScores: Map<string, number>;
}

/**
 * Extract entities from user query
 */
export async function extractQueryEntities(query: string): Promise<string[]> {
  try {
    const result = await extractEntities(query);
    return result.entities
      .filter(e => e.confidence >= 0.6)
      .map(e => e.normalizedName);
  } catch (error) {
    console.error('Error extracting query entities:', error);
    return [];
  }
}

/**
 * Find entities in graph matching query keywords
 */
export async function findMatchingEntities(
  keywords: string[],
  accountId: number,
  limit = 20
): Promise<GraphEntity[]> {
  if (keywords.length === 0) {
    return [];
  }

  try {
    const keywordPatterns = keywords.map(k => k.toLowerCase());
    
    const results = await executeReadQuery<any>(`
      MATCH (e:Entity)
      WHERE e.accountId = $accountId
        AND ANY(keyword IN $keywords WHERE 
          toLower(e.name) CONTAINS toLower(keyword) OR
          toLower(e.normalizedName) CONTAINS toLower(keyword)
        )
      RETURN e
      ORDER BY e.mentionCount DESC, e.confidence DESC
      LIMIT $limit
    `, { accountId, keywords: keywordPatterns, limit: Math.floor(limit) });

    return results.map(r => ({
      id: r.e.properties.id,
      type: r.e.properties.type,
      name: r.e.properties.name,
      normalizedName: r.e.properties.normalizedName,
      confidence: r.e.properties.confidence,
      mentionCount: r.e.properties.mentionCount || 0,
      metadata: JSON.parse(r.e.properties.metadata || '{}'),
      accountId: r.e.properties.accountId,
    }));
  } catch (error) {
    console.error('Error finding matching entities:', error);
    return [];
  }
}

/**
 * Expand entities to get related entities (2-hop neighborhood)
 */
export async function expandEntities(
  entityIds: string[],
  accountId: number,
  maxExpansion = 50
): Promise<{ entities: GraphEntity[]; relationships: GraphRelationship[] }> {
  if (entityIds.length === 0) {
    return { entities: [], relationships: [] };
  }

  try {
    const results = await executeReadQuery<any>(`
      MATCH (e1:Entity)-[r1]-(e2:Entity)
      WHERE e1.id IN $entityIds
        AND e2.accountId = $accountId
      WITH e1, e2, r1, 
           CASE type(r1)
             WHEN 'COMMUNICATES_WITH' THEN r1.strength
             WHEN 'CO_OCCURS_WITH' THEN r1.strength
             ELSE 1
           END as strength
      RETURN DISTINCT e1, e2, r1, type(r1) as relType, strength
      ORDER BY strength DESC
      LIMIT $maxExpansion
    `, { entityIds, accountId, maxExpansion: Math.floor(maxExpansion) });

    const entitiesMap = new Map<string, GraphEntity>();
    const relationships: GraphRelationship[] = [];

    results.forEach((r: any) => {
      // Add entities
      [r.e1, r.e2].forEach((entityNode: any) => {
        const id = entityNode.properties.id;
        if (!entitiesMap.has(id)) {
          entitiesMap.set(id, {
            id,
            type: entityNode.properties.type,
            name: entityNode.properties.name,
            normalizedName: entityNode.properties.normalizedName,
            confidence: entityNode.properties.confidence,
            mentionCount: entityNode.properties.mentionCount || 0,
            metadata: JSON.parse(entityNode.properties.metadata || '{}'),
            accountId: entityNode.properties.accountId,
          });
        }
      });

      // Add relationship
      relationships.push({
        type: r.relType,
        strength: r.strength || 1,
        sourceId: r.e1.properties.id,
        targetId: r.e2.properties.id,
      });
    });

    return {
      entities: Array.from(entitiesMap.values()),
      relationships,
    };
  } catch (error) {
    console.error('Error expanding entities:', error);
    return { entities: [], relationships: [] };
  }
}

/**
 * Get emails linked to entities
 */
export async function getEntityEmails(
  entityIds: string[],
  limit = 50
): Promise<number[]> {
  if (entityIds.length === 0) {
    return [];
  }

  try {
    const results = await executeReadQuery<any>(`
      MATCH (e:Entity)-[r:MENTIONED_IN]->(email:Email)
      WHERE e.id IN $entityIds
      RETURN DISTINCT email.messageId as messageId, 
             email.dateSent as dateSent,
             AVG(r.relevance) as avgRelevance
      ORDER BY avgRelevance DESC, dateSent DESC
      LIMIT $limit
    `, { entityIds, limit: Math.floor(limit) });

    return results.map(r => r.messageId);
  } catch (error) {
    console.error('Error getting entity emails:', error);
    return [];
  }
}

/**
 * Calculate relevance scores for entities based on query
 */
export function calculateRelevanceScores(
  entities: GraphEntity[],
  queryKeywords: string[]
): Map<string, number> {
  const scores = new Map<string, number>();

  entities.forEach(entity => {
    let score = 0;

    // Base score from confidence
    score += entity.confidence * 0.3;

    // Mention count (normalized)
    const mentionScore = Math.min(entity.mentionCount / 100, 1.0);
    score += mentionScore * 0.3;

    // Keyword match score
    const lowerName = entity.normalizedName.toLowerCase();
    const matchCount = queryKeywords.filter(kw => 
      lowerName.includes(kw.toLowerCase())
    ).length;
    const keywordScore = Math.min(matchCount / queryKeywords.length, 1.0);
    score += keywordScore * 0.4;

    scores.set(entity.id, score);
  });

  return scores;
}

/**
 * Main graph retrieval function
 */
export async function retrieveGraphContext(
  query: string,
  accountId: number,
  options: {
    maxEntities?: number;
    maxExpansion?: number;
    maxEmails?: number;
  } = {}
): Promise<GraphRetrievalResult> {
  const {
    maxEntities = 20,
    maxExpansion = 50,
    maxEmails = 50,
  } = options;

  try {
    // Extract entities from query
    const queryKeywords = await extractQueryEntities(query);
    
    // If no entities found, use query words
    const keywords = queryKeywords.length > 0 
      ? queryKeywords 
      : query.toLowerCase().split(/\s+/).filter(w => w.length > 3);

    // Find matching entities
    const matchingEntities = await findMatchingEntities(
      keywords,
      accountId,
      maxEntities
    );

    if (matchingEntities.length === 0) {
      return {
        entities: [],
        relationships: [],
        emailIds: [],
        relevanceScores: new Map(),
      };
    }

    // Expand to related entities
    const entityIds = matchingEntities.map(e => e.id);
    const { entities: expandedEntities, relationships } = await expandEntities(
      entityIds,
      accountId,
      maxExpansion
    );

    // Combine all entities (matching + expanded)
    const allEntitiesMap = new Map<string, GraphEntity>();
    matchingEntities.forEach(e => allEntitiesMap.set(e.id, e));
    expandedEntities.forEach(e => {
      if (!allEntitiesMap.has(e.id)) {
        allEntitiesMap.set(e.id, e);
      }
    });

    const allEntities = Array.from(allEntitiesMap.values());

    // Get related emails
    const allEntityIds = allEntities.map(e => e.id);
    const emailIds = await getEntityEmails(allEntityIds, maxEmails);

    // Calculate relevance scores
    const relevanceScores = calculateRelevanceScores(allEntities, keywords);

    return {
      entities: allEntities,
      relationships,
      emailIds,
      relevanceScores,
    };
  } catch (error) {
    console.error('Error retrieving graph context:', error);
    return {
      entities: [],
      relationships: [],
      emailIds: [],
      relevanceScores: new Map(),
    };
  }
}
