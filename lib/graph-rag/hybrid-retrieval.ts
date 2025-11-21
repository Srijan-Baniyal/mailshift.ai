import { generateQueryEmbedding } from './embedding-service';
import { searchSimilarEmails, VectorSearchResult } from './vector-search';
import { retrieveGraphContext, GraphRetrievalResult } from './graph-retrieval';

/**
 * Hybrid Retrieval for Phase 4: Graph RAG
 * 
 * Combines vector similarity search with graph-based retrieval.
 * Uses Reciprocal Rank Fusion (RRF) for result merging and ranking.
 */

export interface HybridSearchResult {
  messageId: number;
  score: number;
  vectorScore: number;
  graphScore: number;
  recencyScore: number;
  subject: string | null;
  snippet: string | null;
  senderEmail: string | null;
  dateSent: Date | null;
  matchedEntities: string[];
}

export interface HybridRetrievalOptions {
  accountId: number;
  limit?: number;
  vectorWeight?: number;
  graphWeight?: number;
  recencyWeight?: number;
  dateRange?: {
    start?: Date;
    end?: Date;
  };
}

// RRF constant (k parameter)
const RRF_K = 60;

/**
 * Calculate Reciprocal Rank Fusion score
 */
function calculateRRF(rank: number): number {
  return 1.0 / (RRF_K + rank);
}

/**
 * Calculate recency score (exponential decay)
 */
function calculateRecencyScore(date: Date | null): number {
  if (!date) return 0.1;
  
  const now = new Date();
  const daysDiff = (now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24);
  
  // Exponential decay: score = e^(-days/30)
  // Recent emails (0-30 days) get scores between 1.0 and 0.37
  const score = Math.exp(-daysDiff / 30);
  return Math.max(0.01, Math.min(1.0, score));
}

/**
 * Perform hybrid retrieval combining vector and graph search
 */
export async function performHybridRetrieval(
  query: string,
  options: HybridRetrievalOptions
): Promise<HybridSearchResult[]> {
  const {
    accountId,
    limit = 10,
    vectorWeight = 0.4,
    graphWeight = 0.4,
    recencyWeight = 0.2,
    dateRange,
  } = options;

  try {
    // Run vector and graph search in parallel
    const [vectorResults, graphResults] = await Promise.all([
      performVectorSearch(query, accountId, dateRange, limit * 2),
      performGraphSearch(query, accountId, limit * 2),
    ]);

    // Merge and rank results
    const mergedResults = mergeResults(
      vectorResults,
      graphResults,
      vectorWeight,
      graphWeight,
      recencyWeight
    );

    // Sort by final score and limit
    return mergedResults
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  } catch (error) {
    console.error('Error in hybrid retrieval:', error);
    return [];
  }
}

/**
 * Perform vector similarity search
 */
async function performVectorSearch(
  query: string,
  accountId: number,
  dateRange: { start?: Date; end?: Date } | undefined,
  limit: number
): Promise<VectorSearchResult[]> {
  try {
    // Generate query embedding
    const { embedding } = await generateQueryEmbedding(query);

    // Search for similar emails
    return await searchSimilarEmails(embedding, {
      accountId,
      limit,
      minSimilarity: 0.5, // Lower threshold for hybrid
      dateRange,
    });
  } catch (error) {
    console.error('Error in vector search:', error);
    return [];
  }
}

/**
 * Perform graph-based search
 */
async function performGraphSearch(
  query: string,
  accountId: number,
  limit: number
): Promise<{ emailIds: number[]; relevanceScores: Map<string, number>; graphResult: GraphRetrievalResult }> {
  try {
    const graphResult = await retrieveGraphContext(query, accountId, {
      maxEmails: limit,
    });

    return {
      emailIds: graphResult.emailIds,
      relevanceScores: graphResult.relevanceScores,
      graphResult,
    };
  } catch (error) {
    console.error('Error in graph search:', error);
    return {
      emailIds: [],
      relevanceScores: new Map(),
      graphResult: {
        entities: [],
        relationships: [],
        emailIds: [],
        relevanceScores: new Map(),
      },
    };
  }
}

/**
 * Merge vector and graph results using RRF
 */
function mergeResults(
  vectorResults: VectorSearchResult[],
  graphResults: { emailIds: number[]; relevanceScores: Map<string, number>; graphResult: GraphRetrievalResult },
  vectorWeight: number,
  graphWeight: number,
  recencyWeight: number
): HybridSearchResult[] {
  const resultsMap = new Map<number, HybridSearchResult>();

  // Process vector results
  vectorResults.forEach((result, rank) => {
    const rrfScore = calculateRRF(rank);
    const recencyScore = calculateRecencyScore(result.dateSent);

    resultsMap.set(result.messageId, {
      messageId: result.messageId,
      score: 0, // Will be calculated later
      vectorScore: result.similarity * rrfScore,
      graphScore: 0,
      recencyScore,
      subject: result.subject,
      snippet: result.snippet,
      senderEmail: result.senderEmail,
      dateSent: result.dateSent,
      matchedEntities: [],
    });
  });

  // Process graph results
  graphResults.emailIds.forEach((emailId, rank) => {
    const rrfScore = calculateRRF(rank);
    
    // Average relevance of matched entities for this email
    const avgEntityRelevance = Array.from(graphResults.relevanceScores.values())
      .reduce((sum, score) => sum + score, 0) / 
      (graphResults.relevanceScores.size || 1);

    const existing = resultsMap.get(emailId);
    
    if (existing) {
      // Email found in both searches - update graph score
      existing.graphScore = avgEntityRelevance * rrfScore;
      existing.matchedEntities = graphResults.graphResult.entities
        .map(e => e.name)
        .slice(0, 5);
    } else {
      // Email only found in graph search
      resultsMap.set(emailId, {
        messageId: emailId,
        score: 0,
        vectorScore: 0,
        graphScore: avgEntityRelevance * rrfScore,
        recencyScore: 0.5, // Default recency score
        subject: null,
        snippet: null,
        senderEmail: null,
        dateSent: null,
        matchedEntities: graphResults.graphResult.entities
          .map(e => e.name)
          .slice(0, 5),
      });
    }
  });

  // Calculate final weighted scores
  const results = Array.from(resultsMap.values());
  results.forEach(result => {
    result.score = 
      (result.vectorScore * vectorWeight) +
      (result.graphScore * graphWeight) +
      (result.recencyScore * recencyWeight);
  });

  return results;
}

/**
 * Explain hybrid search result (for debugging/transparency)
 */
export function explainResult(result: HybridSearchResult): string {
  return `
Email ID: ${result.messageId}
Final Score: ${result.score.toFixed(3)}
  - Vector Score: ${result.vectorScore.toFixed(3)} (semantic similarity)
  - Graph Score: ${result.graphScore.toFixed(3)} (entity matches)
  - Recency Score: ${result.recencyScore.toFixed(3)} (time decay)

Subject: ${result.subject || 'Unknown'}
Matched Entities: ${result.matchedEntities.join(', ') || 'None'}
`.trim();
}
