import { generateQueryEmbedding } from './embedding-service';
import { searchSimilarEmails, VectorSearchResult } from './vector-search';
import { retrieveGraphContext, GraphRetrievalResult } from './graph-retrieval';
import { searchByKeywords, KeywordSearchResult } from './keyword-search';

/**
 * Hybrid Retrieval for Phase 4: Graph RAG
 * 
 * Combines three search methods for comprehensive retrieval:
 * 1. Vector similarity search (semantic understanding)
 * 2. Graph-based retrieval (entity relationships)
 * 3. Keyword search (exact term matching)
 * 
 * Uses Reciprocal Rank Fusion (RRF) for result merging and ranking.
 */

export interface HybridSearchResult {
  messageId: number;
  score: number;
  vectorScore: number;
  graphScore: number;
  keywordScore: number;
  recencyScore: number;
  subject: string | null;
  snippet: string | null;
  senderEmail: string | null;
  dateSent: Date | null;
  matchedEntities: string[];
  keywordMatches: Array<{
    term: string;
    field: string;
    context: string;
  }>;
  explanation?: string;
}

export interface HybridRetrievalOptions {
  accountId: number;
  limit?: number;
  vectorWeight?: number;
  graphWeight?: number;
  keywordWeight?: number;
  recencyWeight?: number;
  dateRange?: {
    start?: Date;
    end?: Date;
  };
  includeExplanations?: boolean;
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
 * Perform hybrid retrieval combining vector, graph, and keyword search
 */
export async function performHybridRetrieval(
  query: string,
  options: HybridRetrievalOptions
): Promise<HybridSearchResult[]> {
  const {
    accountId,
    limit = 10,
    vectorWeight = 0.3,
    graphWeight = 0.3,
    keywordWeight = 0.2,
    recencyWeight = 0.2,
    dateRange,
    includeExplanations = false,
  } = options;

  try {
    // Run vector, graph, and keyword search in parallel
    const [vectorResults, graphResults, keywordResults] = await Promise.all([
      performVectorSearch(query, accountId, dateRange, limit * 2),
      performGraphSearch(query, accountId, limit * 2),
      performKeywordSearch(query, accountId, limit * 2),
    ]);

    // Merge and rank results
    const mergedResults = mergeResults(
      vectorResults,
      graphResults,
      keywordResults,
      vectorWeight,
      graphWeight,
      keywordWeight,
      recencyWeight,
      includeExplanations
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
 * Perform keyword search
 */
async function performKeywordSearch(
  query: string,
  accountId: number,
  limit: number
): Promise<KeywordSearchResult[]> {
  try {
    return await searchByKeywords(query, {
      accountId,
      limit,
      searchSubject: true,
      searchBody: true,
      searchSender: true,
    });
  } catch (error) {
    console.error('Error in keyword search:', error);
    return [];
  }
}

/**
 * Merge vector, graph, and keyword results using RRF
 */
function mergeResults(
  vectorResults: VectorSearchResult[],
  graphResults: { emailIds: number[]; relevanceScores: Map<string, number>; graphResult: GraphRetrievalResult },
  keywordResults: KeywordSearchResult[],
  vectorWeight: number,
  graphWeight: number,
  keywordWeight: number,
  recencyWeight: number,
  includeExplanations: boolean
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
      keywordScore: 0,
      recencyScore,
      subject: result.subject,
      snippet: result.snippet,
      senderEmail: result.senderEmail,
      dateSent: result.dateSent,
      matchedEntities: [],
      keywordMatches: [],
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
        keywordScore: 0,
        recencyScore: 0.5, // Default recency score
        subject: null,
        snippet: null,
        senderEmail: null,
        dateSent: null,
        matchedEntities: graphResults.graphResult.entities
          .map(e => e.name)
          .slice(0, 5),
        keywordMatches: [],
      });
    }
  });

  // Process keyword results
  keywordResults.forEach((result, rank) => {
    const rrfScore = calculateRRF(rank);
    const existing = resultsMap.get(result.messageId);
    
    if (existing) {
      // Email found in multiple searches - update keyword score
      existing.keywordScore = result.score * rrfScore;
      existing.keywordMatches = result.matches.map(m => ({
        term: m.term,
        field: m.field,
        context: m.context,
      }));
    } else {
      // Email only found in keyword search
      const recencyScore = calculateRecencyScore(result.dateSent);
      resultsMap.set(result.messageId, {
        messageId: result.messageId,
        score: 0,
        vectorScore: 0,
        graphScore: 0,
        keywordScore: result.score * rrfScore,
        recencyScore,
        subject: result.subject,
        snippet: result.snippet,
        senderEmail: result.senderEmail,
        dateSent: result.dateSent,
        matchedEntities: [],
        keywordMatches: result.matches.map(m => ({
          term: m.term,
          field: m.field,
          context: m.context,
        })),
      });
    }
  });

  // Calculate final weighted scores
  const results = Array.from(resultsMap.values());
  results.forEach(result => {
    result.score = 
      (result.vectorScore * vectorWeight) +
      (result.graphScore * graphWeight) +
      (result.keywordScore * keywordWeight) +
      (result.recencyScore * recencyWeight);
    
    // Add explanation if requested
    if (includeExplanations) {
      result.explanation = explainResult(result);
    }
  });

  return results;
}

/**
 * Explain hybrid search result (for debugging/transparency)
 */
export function explainResult(result: HybridSearchResult): string {
  const keywordInfo = result.keywordMatches.length > 0
    ? `\nKeyword Matches: ${result.keywordMatches.map(m => `"${m.term}" in ${m.field}`).join(', ')}`
    : '';

  return `
Email ID: ${result.messageId}
Final Score: ${result.score.toFixed(3)}
  - Vector Score: ${result.vectorScore.toFixed(3)} (semantic similarity)
  - Graph Score: ${result.graphScore.toFixed(3)} (entity matches)
  - Keyword Score: ${result.keywordScore.toFixed(3)} (exact term matching)
  - Recency Score: ${result.recencyScore.toFixed(3)} (time decay)

Subject: ${result.subject || 'Unknown'}
Matched Entities: ${result.matchedEntities.join(', ') || 'None'}${keywordInfo}
`.trim();
}
