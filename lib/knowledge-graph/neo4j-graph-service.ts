import { executeWriteQuery, executeReadQuery, executeBatchWrite } from '@/database/neo4j-client';
import { ExtractedEntity, EntityExtractionResult } from './entity-extractor';

/**
 * Neo4j Knowledge Graph Service
 * 
 * Manages the knowledge graph in Neo4j:
 * - Stores entities (Person, Organization, Topic, Project, etc.)
 * - Creates relationships between entities
 * - Links entities to emails
 * - Analyzes communication patterns
 */

export interface GraphEntity {
  id: string;
  type: string;
  name: string;
  normalizedName: string;
  accountId: number;
  confidence: number;
  metadata: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
  mentionCount?: number;
  // Person-specific properties
  email?: string;
  // Organization-specific properties
  domain?: string;
}

export interface GraphRelationship {
  type: string;
  strength: number;
  confidence: number;
  context?: string;
  createdAt: Date;
  lastSeenAt: Date;
  interactionCount?: number;
  // Additional properties for compatibility
  fromEntity?: string;
  toEntity?: string;
  relationshipType?: string;
}

/**
 * Store extracted entities in Neo4j
 */
export async function storeEntities(
  entities: ExtractedEntity[],
  accountId: number,
  messageId: number
): Promise<void> {
  if (entities.length === 0) return;

  const queries = [];

  // Create or merge entities
  for (const entity of entities) {
    const entityId = `${accountId}-${entity.type}-${entity.normalizedName}`;
    
    // Label for specific type (Person, Organization, etc.)
    const typeLabel = entity.type.charAt(0).toUpperCase() + entity.type.slice(1);
    
    const query = {
      cypher: `
        MERGE (e:Entity:${typeLabel} {id: $entityId})
        ON CREATE SET
          e.name = $name,
          e.normalizedName = $normalizedName,
          e.type = $type,
          e.accountId = $accountId,
          e.confidence = $confidence,
          e.metadata = $metadata,
          e.createdAt = datetime(),
          e.updatedAt = datetime(),
          e.mentionCount = 1
        ON MATCH SET
          e.updatedAt = datetime(),
          e.mentionCount = COALESCE(e.mentionCount, 0) + 1,
          e.confidence = CASE 
            WHEN $confidence > e.confidence THEN $confidence 
            ELSE e.confidence 
          END
        RETURN e
      `,
      params: {
        entityId,
        name: entity.name,
        normalizedName: entity.normalizedName,
        type: entity.type,
        accountId,
        confidence: entity.confidence,
        metadata: JSON.stringify(entity.metadata || {})
      }
    };
    
    queries.push(query);
  }

  await executeBatchWrite(queries);
}

/**
 * Link entities to a specific email
 */
export async function linkEntitiesToEmail(
  entities: ExtractedEntity[],
  accountId: number,
  messageId: number,
  subject: string,
  dateSent: Date
): Promise<void> {
  if (entities.length === 0) return;

  // First, create/update the email node
  await executeWriteQuery(`
    MERGE (email:Email {messageId: $messageId})
    ON CREATE SET
      email.accountId = $accountId,
      email.subject = $subject,
      email.dateSent = datetime($dateSent),
      email.createdAt = datetime()
    ON MATCH SET
      email.updatedAt = datetime()
    RETURN email
  `, {
    messageId,
    accountId,
    subject,
    dateSent: dateSent.toISOString()
  });

  // Link entities to email
  const linkQueries = entities.map(entity => {
    const entityId = `${accountId}-${entity.type}-${entity.normalizedName}`;
    
    return {
      cypher: `
        MATCH (e:Entity {id: $entityId})
        MATCH (email:Email {messageId: $messageId})
        MERGE (e)-[r:MENTIONED_IN]->(email)
        ON CREATE SET
          r.relevance = $confidence,
          r.context = $context,
          r.createdAt = datetime()
        RETURN r
      `,
      params: {
        entityId,
        messageId,
        confidence: entity.confidence,
        context: entity.context
      }
    };
  });

  await executeBatchWrite(linkQueries);
}

/**
 * Create communication relationship between people
 */
export async function createCommunicationRelationship(
  senderEmail: string,
  recipientEmails: string[],
  accountId: number,
  messageId: number
): Promise<void> {
  if (recipientEmails.length === 0) return;

  const senderNormalizedName = senderEmail.toLowerCase();
  const senderEntityId = `${accountId}-person-${senderNormalizedName}`;

  for (const recipientEmail of recipientEmails) {
    const recipientNormalizedName = recipientEmail.toLowerCase();
    const recipientEntityId = `${accountId}-person-${recipientNormalizedName}`;

    await executeWriteQuery(`
      MATCH (sender:Person {id: $senderEntityId})
      MATCH (recipient:Person {id: $recipientEntityId})
      MERGE (sender)-[r:COMMUNICATES_WITH]->(recipient)
      ON CREATE SET
        r.strength = 1,
        r.interactionCount = 1,
        r.firstSeen = datetime(),
        r.lastSeen = datetime(),
        r.messageIds = [$messageId]
      ON MATCH SET
        r.strength = r.strength + 1,
        r.interactionCount = r.interactionCount + 1,
        r.lastSeen = datetime(),
        r.messageIds = r.messageIds + $messageId
      RETURN r
    `, {
      senderEntityId,
      recipientEntityId,
      messageId
    });
  }
}

/**
 * Create co-occurrence relationships between entities in same email
 */
export async function createCooccurrenceRelationships(
  entities: ExtractedEntity[],
  accountId: number,
  messageId: number
): Promise<void> {
  if (entities.length < 2) return;

  const queries = [];

  // Create relationships between all entity pairs
  for (let i = 0; i < entities.length; i++) {
    for (let j = i + 1; j < entities.length; j++) {
      const entity1 = entities[i];
      const entity2 = entities[j];
      
      const entity1Id = `${accountId}-${entity1.type}-${entity1.normalizedName}`;
      const entity2Id = `${accountId}-${entity2.type}-${entity2.normalizedName}`;

      queries.push({
        cypher: `
          MATCH (e1:Entity {id: $entity1Id})
          MATCH (e2:Entity {id: $entity2Id})
          MERGE (e1)-[r:CO_OCCURS_WITH]-(e2)
          ON CREATE SET
            r.strength = 1,
            r.occurrenceCount = 1,
            r.firstSeen = datetime(),
            r.lastSeen = datetime()
          ON MATCH SET
            r.strength = r.strength + 1,
            r.occurrenceCount = r.occurrenceCount + 1,
            r.lastSeen = datetime()
          RETURN r
        `,
        params: {
          entity1Id,
          entity2Id
        }
      });
    }
  }

  if (queries.length > 0) {
    await executeBatchWrite(queries);
  }
}

/**
 * Get entities for an account
 */
export async function getEntitiesForAccount(
  accountId: number,
  entityType?: string,
  limit = 50
): Promise<GraphEntity[]> {
  const typeFilter = entityType ? `AND e.type = '${entityType}'` : '';
  
  const results = await executeReadQuery<any>(`
    MATCH (e:Entity)
    WHERE e.accountId = $accountId ${typeFilter}
    RETURN e
    ORDER BY e.mentionCount DESC, e.confidence DESC
    LIMIT $limit
  `, { accountId, limit });

  return results.map(r => ({
    id: r.e.properties.id,
    type: r.e.properties.type,
    name: r.e.properties.name,
    normalizedName: r.e.properties.normalizedName,
    accountId: r.e.properties.accountId,
    confidence: r.e.properties.confidence,
    metadata: JSON.parse(r.e.properties.metadata || '{}'),
    createdAt: new Date(r.e.properties.createdAt),
    updatedAt: new Date(r.e.properties.updatedAt),
    mentionCount: r.e.properties.mentionCount
  }));
}

/**
 * Get related entities (entities that co-occur frequently)
 */
export async function getRelatedEntities(
  entityId: string,
  accountId: number,
  limit = 20
): Promise<Array<{ entity: GraphEntity; relationship: GraphRelationship }>> {
  const results = await executeReadQuery<any>(`
    MATCH (e1:Entity {id: $entityId})-[r:CO_OCCURS_WITH]-(e2:Entity)
    WHERE e2.accountId = $accountId
    RETURN e2, r
    ORDER BY r.strength DESC
    LIMIT $limit
  `, { entityId, accountId, limit });

  return results.map(r => ({
    entity: {
      id: r.e2.properties.id,
      type: r.e2.properties.type,
      name: r.e2.properties.name,
      normalizedName: r.e2.properties.normalizedName,
      accountId: r.e2.properties.accountId,
      confidence: r.e2.properties.confidence,
      metadata: JSON.parse(r.e2.properties.metadata || '{}'),
      createdAt: new Date(r.e2.properties.createdAt),
      updatedAt: new Date(r.e2.properties.updatedAt),
      mentionCount: r.e2.properties.mentionCount
    },
    relationship: {
      type: 'CO_OCCURS_WITH',
      strength: r.r.properties.strength,
      confidence: r.r.properties.occurrenceCount / 10, // Normalize
      createdAt: new Date(r.r.properties.firstSeen),
      lastSeenAt: new Date(r.r.properties.lastSeen),
      interactionCount: r.r.properties.occurrenceCount
    }
  }));
}

/**
 * Get communication network for a person
 */
export async function getCommunicationNetwork(
  personEmail: string,
  accountId: number,
  limit = 50
): Promise<Array<{ person: GraphEntity; relationship: GraphRelationship }>> {
  const personEntityId = `${accountId}-person-${personEmail.toLowerCase()}`;
  
  const results = await executeReadQuery<any>(`
    MATCH (p1:Person {id: $personEntityId})-[r:COMMUNICATES_WITH]-(p2:Person)
    WHERE p2.accountId = $accountId
    RETURN p2, r
    ORDER BY r.strength DESC
    LIMIT $limit
  `, { personEntityId, accountId, limit });

  return results.map(r => ({
    person: {
      id: r.p2.properties.id,
      type: 'person',
      name: r.p2.properties.name,
      normalizedName: r.p2.properties.normalizedName,
      accountId: r.p2.properties.accountId,
      confidence: r.p2.properties.confidence,
      metadata: JSON.parse(r.p2.properties.metadata || '{}'),
      createdAt: new Date(r.p2.properties.createdAt),
      updatedAt: new Date(r.p2.properties.updatedAt),
      mentionCount: r.p2.properties.mentionCount
    },
    relationship: {
      type: 'COMMUNICATES_WITH',
      strength: r.r.properties.strength,
      confidence: r.r.properties.interactionCount / 20,
      createdAt: new Date(r.r.properties.firstSeen),
      lastSeenAt: new Date(r.r.properties.lastSeen),
      interactionCount: r.r.properties.interactionCount
    }
  }));
}

/**
 * Get emails related to an entity
 */
export async function getEntityEmails(
  entityId: string,
  limit = 20
): Promise<Array<{ messageId: number; subject: string; dateSent: Date; relevance: number }>> {
  const results = await executeReadQuery<any>(`
    MATCH (e:Entity {id: $entityId})-[r:MENTIONED_IN]->(email:Email)
    RETURN email, r.relevance as relevance
    ORDER BY email.dateSent DESC
    LIMIT $limit
  `, { entityId, limit });

  return results.map(r => ({
    messageId: r.email.properties.messageId,
    subject: r.email.properties.subject,
    dateSent: new Date(r.email.properties.dateSent),
    relevance: r.relevance
  }));
}

/**
 * Search entities by name
 */
export async function searchEntities(
  accountId: number,
  searchTerm: string,
  entityType?: string,
  limit = 20
): Promise<GraphEntity[]> {
  const typeFilter = entityType ? `AND e.type = '${entityType}'` : '';
  
  const results = await executeReadQuery<any>(`
    MATCH (e:Entity)
    WHERE e.accountId = $accountId ${typeFilter}
      AND (toLower(e.name) CONTAINS toLower($searchTerm) 
           OR toLower(e.normalizedName) CONTAINS toLower($searchTerm))
    RETURN e
    ORDER BY e.mentionCount DESC
    LIMIT $limit
  `, { accountId, searchTerm, limit });

  return results.map(r => ({
    id: r.e.properties.id,
    type: r.e.properties.type,
    name: r.e.properties.name,
    normalizedName: r.e.properties.normalizedName,
    accountId: r.e.properties.accountId,
    confidence: r.e.properties.confidence,
    metadata: JSON.parse(r.e.properties.metadata || '{}'),
    createdAt: new Date(r.e.properties.createdAt),
    updatedAt: new Date(r.e.properties.updatedAt),
    mentionCount: r.e.properties.mentionCount
  }));
}

/**
 * Get graph statistics for an account
 */
export async function getGraphStats(accountId: number): Promise<{
  totalEntities: number;
  entitiesByType: Record<string, number>;
  totalRelationships: number;
  totalEmails: number;
}> {
  // Total entities
  const entityResult = await executeReadQuery<any>(`
    MATCH (e:Entity {accountId: $accountId})
    RETURN count(e) as count
  `, { accountId });
  
  // Entities by type
  const typeResult = await executeReadQuery<any>(`
    MATCH (e:Entity {accountId: $accountId})
    RETURN e.type as type, count(e) as count
  `, { accountId });
  
  // Total relationships
  const relResult = await executeReadQuery<any>(`
    MATCH (e1:Entity {accountId: $accountId})-[r]-(e2:Entity {accountId: $accountId})
    RETURN count(r) as count
  `, { accountId });
  
  // Total emails
  const emailResult = await executeReadQuery<any>(`
    MATCH (email:Email {accountId: $accountId})
    RETURN count(email) as count
  `, { accountId });
  
  const entitiesByType: Record<string, number> = {};
  typeResult.forEach(r => {
    entitiesByType[r.type] = r.count;
  });
  
  return {
    totalEntities: entityResult[0]?.count || 0,
    entitiesByType,
    totalRelationships: relResult[0]?.count || 0,
    totalEmails: emailResult[0]?.count || 0
  };
}

/**
 * Process email and build knowledge graph
 */
export async function processEmailForGraph(
  extractionResult: EntityExtractionResult,
  accountId: number,
  messageId: number,
  subject: string,
  dateSent: Date,
  senderEmail: string,
  recipientEmails: string[]
): Promise<void> {
  const { entities } = extractionResult;
  
  // Store entities
  await storeEntities(entities, accountId, messageId);
  
  // Link entities to email
  await linkEntitiesToEmail(entities, accountId, messageId, subject, dateSent);
  
  // Create communication relationships
  await createCommunicationRelationship(senderEmail, recipientEmails, accountId, messageId);
  
  // Create co-occurrence relationships
  await createCooccurrenceRelationships(entities, accountId, messageId);
}
