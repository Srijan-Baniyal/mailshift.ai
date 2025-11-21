import { GraphRAGQuery, GraphRAGResponse, GraphRAGContext, Entity } from '@/types/graph-rag';
import { performHybridRetrieval } from './hybrid-retrieval';
import { retrieveGraphContext } from './graph-retrieval';
import { buildContext, buildSystemPrompt, buildUserPrompt, formatSources, getContextStats } from './context-builder';
import { db } from '@/database/client';
import { emailMessages } from '@/database/schema';
import { eq, inArray, and } from 'drizzle-orm';
import { streamText } from 'ai';
import { openai } from '@ai-sdk/openai';

/**
 * RAG Pipeline Orchestrator for Phase 4: Graph RAG
 * 
 * Executes the complete Graph RAG flow:
 * 1. Entity extraction from question
 * 2. Hybrid retrieval (graph + vector search)
 * 3. Context building
 * 4. LLM generation with streaming
 */

export interface RAGPipelineOptions {
  stream?: boolean;
  maxResults?: number;
  includeEmailContent?: boolean;
  minRelevance?: number;
  contextDepth?: number;
}

/**
 * Execute the complete Graph RAG pipeline
 */
export async function executeGraphRAG(
  query: GraphRAGQuery
): Promise<GraphRAGResponse> {
  const startTime = Date.now();
  
  const {
    question,
    accountId,
    userId,
    options = {},
  } = query;

  const {
    maxResults = 10,
    includeEmailContent = true,
    minRelevance = 0.3,
    contextDepth = 2,
  } = options;

  try {
    console.log(`[Graph RAG] Starting pipeline for question: "${question}"`);

    // Step 1: Perform hybrid retrieval
    const hybridResults = await performHybridRetrieval(question, {
      accountId,
      limit: maxResults,
      vectorWeight: 0.4,
      graphWeight: 0.4,
      recencyWeight: 0.2,
    });

    console.log(`[Graph RAG] Retrieved ${hybridResults.length} hybrid results`);

    // Step 2: Retrieve detailed graph context
    const graphContext = await retrieveGraphContext(question, accountId, {
      maxEmails: maxResults,
      depth: contextDepth,
    });

    console.log(`[Graph RAG] Retrieved ${graphContext.entities.length} entities from graph`);

    // Step 3: Fetch email details for top results
    const emailIds = hybridResults.map(r => r.messageId);
    const emails = await fetchEmailDetails(emailIds, accountId);

    // Step 4: Build RAG context
    const ragContext: GraphRAGContext = {
      entities: graphContext.entities.map(e => ({
        id: e.id,
        name: e.name,
        type: e.type as any,
        email: e.email,
        domain: e.domain,
        confidence: e.confidence,
        mentionCount: e.mentionCount || 0,
        accountId: e.accountId,
      })),
      emails: emails.map((email, idx) => ({
        id: email.id,
        subject: email.subject || 'No subject',
        snippet: email.bodyPreview || email.snippet || '',
        date: email.dateSent || new Date(),
        relevance: hybridResults.find(r => r.messageId === email.id)?.score || 0.5,
      })),
      relationships: graphContext.relationships.map(rel => ({
        from: rel.fromEntity,
        to: rel.toEntity,
        type: rel.type,
        strength: rel.strength,
      })),
    };

    // Get context stats
    const stats = getContextStats(ragContext);
    console.log(`[Graph RAG] Context stats:`, stats);

    // Step 5: Build prompts
    const contextText = buildContext(ragContext, question, {
      maxTokens: 6000,
      prioritizeRecent: true,
      includeRelationships: true,
      includeEmailContent,
    });

    const systemPrompt = buildSystemPrompt();
    const userPrompt = buildUserPrompt(question, contextText);

    // Step 6: Generate answer with LLM
    const answer = await generateAnswer(systemPrompt, userPrompt);

    // Step 7: Format sources
    const sources = formatSources(ragContext.entities, ragContext.emails);

    const processingTime = Date.now() - startTime;
    console.log(`[Graph RAG] Pipeline completed in ${processingTime}ms`);

    return {
      answer,
      sources,
      entities: ragContext.entities,
      confidence: calculateConfidence(ragContext, hybridResults),
      processingTime,
      metadata: {
        entitiesExtracted: ragContext.entities.length,
        graphNodesRetrieved: graphContext.entities.length,
        emailsSearched: emails.length,
      },
    };
  } catch (error) {
    console.error('[Graph RAG] Pipeline error:', error);
    throw new Error(`Graph RAG pipeline failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Execute Graph RAG with streaming response
 */
export async function executeGraphRAGStream(
  query: GraphRAGQuery,
  onChunk?: (chunk: string) => void
): Promise<{
  stream: ReadableStream;
  sources: any[];
  entities: Entity[];
}> {
  const {
    question,
    accountId,
    options = {},
  } = query;

  const {
    maxResults = 10,
    includeEmailContent = true,
    contextDepth = 2,
  } = options;

  // Perform retrieval (same as non-streaming)
  const hybridResults = await performHybridRetrieval(question, {
    accountId,
    limit: maxResults,
  });

  const graphContext = await retrieveGraphContext(question, accountId, {
    maxEmails: maxResults,
    depth: contextDepth,
  });

  const emailIds = hybridResults.map(r => r.messageId);
  const emails = await fetchEmailDetails(emailIds, accountId);

  const ragContext: GraphRAGContext = {
    entities: graphContext.entities.map(e => ({
      id: e.id,
      name: e.name,
      type: e.type as any,
      email: e.email,
      domain: e.domain,
      confidence: e.confidence,
      mentionCount: e.mentionCount || 0,
      accountId: e.accountId,
    })),
    emails: emails.map((email) => ({
      id: email.id,
      subject: email.subject || 'No subject',
      snippet: email.bodyPreview || email.snippet || '',
      date: email.dateSent || new Date(),
      relevance: hybridResults.find(r => r.messageId === email.id)?.score || 0.5,
    })),
    relationships: graphContext.relationships.map(rel => ({
      from: rel.fromEntity,
      to: rel.toEntity,
      type: rel.type,
      strength: rel.strength,
    })),
  };

  const contextText = buildContext(ragContext, question, {
    maxTokens: 6000,
    includeEmailContent,
  });

  const systemPrompt = buildSystemPrompt();
  const userPrompt = buildUserPrompt(question, contextText);

  // Stream the response
  const result = await streamText({
    model: openai('gpt-4o-mini'),
    system: systemPrompt,
    prompt: userPrompt,
    temperature: 0.7,
    maxTokens: 1000,
  });

  const sources = formatSources(ragContext.entities, ragContext.emails);

  return {
    stream: result.textStream,
    sources,
    entities: ragContext.entities,
  };
}

/**
 * Fetch email details from database
 */
async function fetchEmailDetails(
  messageIds: number[],
  accountId: number
): Promise<Array<{
  id: number;
  subject: string | null;
  bodyPreview: string | null;
  snippet: string | null;
  dateSent: Date | null;
  senderEmail: string | null;
}>> {
  if (messageIds.length === 0) return [];

  try {
    const messages = await db
      .select({
        id: emailMessages.id,
        subject: emailMessages.subject,
        bodyPreview: emailMessages.bodyPreview,
        snippet: emailMessages.snippet,
        dateSent: emailMessages.dateSent,
        senderEmail: emailMessages.senderEmail,
      })
      .from(emailMessages)
      .where(
        and(
          inArray(emailMessages.id, messageIds),
          eq(emailMessages.accountId, accountId)
        )
      )
      .limit(50);

    return messages;
  } catch (error) {
    console.error('Error fetching email details:', error);
    return [];
  }
}

/**
 * Generate answer using LLM
 */
async function generateAnswer(
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  try {
    const result = await streamText({
      model: openai('gpt-4o-mini'),
      system: systemPrompt,
      prompt: userPrompt,
      temperature: 0.7,
      maxTokens: 1000,
    });

    // Collect full text from stream
    let fullText = '';
    for await (const chunk of result.textStream) {
      fullText += chunk;
    }

    return fullText;
  } catch (error) {
    console.error('Error generating answer:', error);
    throw new Error('Failed to generate answer from LLM');
  }
}

/**
 * Calculate confidence score for the response
 */
function calculateConfidence(
  context: GraphRAGContext,
  hybridResults: any[]
): number {
  if (hybridResults.length === 0) return 0.1;

  // Factors that increase confidence:
  // 1. Number of high-relevance results
  // 2. Number of entities found
  // 3. Average score of results

  const avgScore = hybridResults.reduce((sum, r) => sum + r.score, 0) / hybridResults.length;
  const entityFactor = Math.min(context.entities.length / 5, 1); // Max 5 entities = 1.0
  const resultFactor = Math.min(hybridResults.length / 10, 1); // Max 10 results = 1.0

  const confidence = (avgScore * 0.5) + (entityFactor * 0.25) + (resultFactor * 0.25);
  
  return Math.max(0.1, Math.min(1.0, confidence));
}

/**
 * Extract key entities from question (lightweight NER)
 */
export function extractQuestionEntities(question: string): {
  mentions: string[];
  type: 'person' | 'organization' | 'topic' | 'general';
} {
  const lowerQuestion = question.toLowerCase();
  
  // Simple heuristics for entity type
  const personIndicators = ['who', 'person', 'people', 'contact', 'email from', 'message from'];
  const orgIndicators = ['company', 'organization', 'team', 'department'];
  const topicIndicators = ['about', 'regarding', 'topic', 'subject', 'discussion'];

  const isPerson = personIndicators.some(ind => lowerQuestion.includes(ind));
  const isOrg = orgIndicators.some(ind => lowerQuestion.includes(ind));
  const isTopic = topicIndicators.some(ind => lowerQuestion.includes(ind));

  // Extract quoted strings or capitalized words as potential entities
  const quotedMatches = question.match(/"([^"]+)"/g)?.map(m => m.replace(/"/g, '')) || [];
  const capitalizedWords = question.match(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\b/g) || [];

  const mentions = [...new Set([...quotedMatches, ...capitalizedWords])];

  let type: 'person' | 'organization' | 'topic' | 'general' = 'general';
  if (isPerson) type = 'person';
  else if (isOrg) type = 'organization';
  else if (isTopic) type = 'topic';

  return { mentions, type };
}
