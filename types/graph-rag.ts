/**
 * Type definitions for Graph RAG system
 */

export type EntityType = 'person' | 'organization' | 'topic' | 'project' | 'location' | 'event';

export interface Entity {
  id: string;
  name: string;
  type: EntityType;
  email?: string;
  domain?: string;
  confidence: number;
  mentionCount: number;
  accountId: number;
  createdAt?: Date | string;
  updatedAt?: Date | string;
  properties?: Record<string, any>;
}

export interface Source {
  type: 'email' | 'entity' | 'relationship';
  id: string;
  title: string;
  snippet: string;
  relevance: number;
  date?: Date | string;
  metadata?: Record<string, any>;
}

export interface GraphRAGQuery {
  question: string;
  accountId: number;
  userId: string;
  options?: {
    maxResults?: number;
    includeEmailContent?: boolean;
    minRelevance?: number;
    contextDepth?: number;
  };
}

export interface GraphRAGResponse {
  answer: string;
  sources: Source[];
  entities: Entity[];
  confidence: number;
  processingTime?: number;
  metadata?: {
    entitiesExtracted: number;
    graphNodesRetrieved: number;
    emailsSearched: number;
  };
}

export interface GraphNode {
  id: string;
  label: string;
  type: EntityType;
  size?: number;
  color?: string;
  properties: Record<string, any>;
}

export interface GraphEdge {
  id?: string;
  source: string;
  target: string;
  type: string;
  weight: number;
  label?: string;
  properties?: Record<string, any>;
}

export interface GraphNetworkData {
  nodes: GraphNode[];
  edges: GraphEdge[];
  metadata?: {
    totalNodes: number;
    totalEdges: number;
    centerNodeId?: string;
  };
}

export interface EntityWithRelations extends Entity {
  relatedEntities: Array<{
    entity: Entity;
    relationshipType: string;
    strength: number;
  }>;
  recentMentions: Array<{
    messageId: number;
    subject: string;
    date: Date | string;
    relevance: number;
  }>;
  communicationPatterns?: {
    totalInteractions: number;
    lastInteraction: Date | string;
    topContacts: Array<{
      name: string;
      email: string;
      count: number;
    }>;
  };
}

export interface GraphRAGContext {
  entities: Entity[];
  emails: Array<{
    id: number;
    subject: string;
    snippet: string;
    date: Date | string;
    relevance: number;
  }>;
  relationships: Array<{
    from: string;
    to: string;
    type: string;
    strength: number;
  }>;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: Source[];
  entities?: Entity[];
  timestamp: Date | string;
}

export interface EntityFilterOptions {
  type?: EntityType;
  search?: string;
  minConfidence?: number;
  minMentions?: number;
  page?: number;
  limit?: number;
}

export interface NetworkFilterOptions {
  entityId?: string;
  depth?: number;
  minStrength?: number;
  types?: EntityType[];
  limit?: number;
}
