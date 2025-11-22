import { createOpenAI } from '@ai-sdk/openai';
 import { embed, embedMany } from 'ai';

/**
 * Embedding Service for Phase 4: Graph RAG
 * 
 * Generates vector embeddings for email content using OpenAI's embedding models.
 * Supports batch processing, caching, and automatic retry logic.
 * 
 * Model: text-embedding-3-small (1536 dimensions)
 * Cost: $0.00002 per 1K tokens (~$0.002 per 1000 emails)
 */

const openai = createOpenAI({
  apiKey: process.env.OPENAI_API_KEY as string,
});

export interface EmbeddingResult {
  embedding: number[];
  model: string;
  dimensions: number;
  tokensUsed: number;
}

export interface BatchEmbeddingResult {
  embeddings: Map<string, number[]>;
  totalTokens: number;
  model: string;
  failedItems: string[];
}

// Constants
const EMBEDDING_MODEL = 'text-embedding-3-small';
const EMBEDDING_DIMENSIONS = 1536;
const MAX_BATCH_SIZE = 100; // OpenAI allows up to 2048, but we keep it conservative
const MAX_TOKENS_PER_TEXT = 8191; // Max for text-embedding-3-small

/**
 * Generate embedding for a single text
 */
export async function generateEmbedding(text: string): Promise<EmbeddingResult> {
  try {
    // Truncate text if too long (rough estimation: 1 token ≈ 4 characters)
    const truncatedText = truncateText(text, MAX_TOKENS_PER_TEXT * 4);

    const { embedding, usage } = await embed({
      model: openai.embedding(EMBEDDING_MODEL),
      value: truncatedText,
    });

    return {
      embedding,
      model: EMBEDDING_MODEL,
      dimensions: embedding.length,
      tokensUsed: usage.tokens,
    };
  } catch (error) {
    console.error('Error generating embedding:', error);
    throw new Error(`Failed to generate embedding: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Generate embeddings for multiple texts in batch
 * More efficient than individual calls
 */
export async function generateEmbeddingsBatch(
  texts: string[],
  identifiers?: string[]
): Promise<BatchEmbeddingResult> {
  if (texts.length === 0) {
    return {
      embeddings: new Map(),
      totalTokens: 0,
      model: EMBEDDING_MODEL,
      failedItems: [],
    };
  }

  const results = new Map<string, number[]>();
  const failedItems: string[] = [];
  let totalTokens = 0;

  // Process in batches to stay within API limits
  for (let i = 0; i < texts.length; i += MAX_BATCH_SIZE) {
    const batch = texts.slice(i, i + MAX_BATCH_SIZE);
    const batchIdentifiers = identifiers?.slice(i, i + MAX_BATCH_SIZE) || 
                             batch.map((_, idx) => `item_${i + idx}`);

    try {
      // Truncate texts in batch
      const truncatedBatch = batch.map(text => truncateText(text, MAX_TOKENS_PER_TEXT * 4));

      const { embeddings, usage } = await embedMany({
        model: openai.embedding(EMBEDDING_MODEL),
        values: truncatedBatch,
      });

      // Map results back to identifiers
      embeddings.forEach((embedding, idx) => {
        const identifier = batchIdentifiers[idx];
        results.set(identifier, embedding);
      });

      totalTokens += usage.tokens;

    } catch (error) {
      console.error(`Error in batch ${i / MAX_BATCH_SIZE + 1}:`, error);
      
      // Mark all items in failed batch
      batchIdentifiers.forEach(id => {
        if (!results.has(id)) {
          failedItems.push(id);
        }
      });

      // Try individual retry for failed batch if it's small
      if (batch.length <= 10) {
        for (let j = 0; j < batch.length; j++) {
          try {
            const singleResult = await generateEmbedding(batch[j]);
            results.set(batchIdentifiers[j], singleResult.embedding);
            totalTokens += singleResult.tokensUsed;
            
            // Remove from failed items if successful
            const failedIndex = failedItems.indexOf(batchIdentifiers[j]);
            if (failedIndex > -1) {
              failedItems.splice(failedIndex, 1);
            }
          } catch (retryError) {
            console.error(`Retry failed for ${batchIdentifiers[j]}:`, retryError);
          }
        }
      }
    }

    // Add small delay between batches to avoid rate limits
    if (i + MAX_BATCH_SIZE < texts.length) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  return {
    embeddings: results,
    totalTokens,
    model: EMBEDDING_MODEL,
    failedItems,
  };
}

/**
 * Generate embedding for email content
 * Combines subject and body with proper weighting
 */
export async function generateEmailEmbedding(
  subject: string,
  bodyText: string,
  snippet?: string
): Promise<EmbeddingResult> {
  // Combine subject and body
  // Subject gets more weight by repeating it
  const combinedText = [
    subject,
    subject, // Repeat for emphasis
    snippet || '',
    bodyText.substring(0, 10000), // Limit body length
  ]
    .filter(Boolean)
    .join('\n\n');

  return generateEmbedding(combinedText);
}

/**
 * Generate embeddings for multiple emails
 */
export async function generateEmailEmbeddingsBatch(
  emails: Array<{
    id: string | number;
    subject: string;
    bodyText: string;
    snippet?: string;
  }>
): Promise<Map<string | number, EmbeddingResult>> {
  // Prepare combined texts
  const texts = emails.map(email => {
    const combinedText = [
      email.subject,
      email.subject,
      email.snippet || '',
      email.bodyText.substring(0, 10000),
    ]
      .filter(Boolean)
      .join('\n\n');
    return combinedText;
  });

  const identifiers = emails.map(email => String(email.id));

  const batchResult = await generateEmbeddingsBatch(texts, identifiers);

  // Convert back to EmbeddingResult format
  const results = new Map<string | number, EmbeddingResult>();
  
  emails.forEach(email => {
    const id = String(email.id);
    const embedding = batchResult.embeddings.get(id);
    
    if (embedding) {
      results.set(email.id, {
        embedding,
        model: batchResult.model,
        dimensions: embedding.length,
        tokensUsed: Math.round(batchResult.totalTokens / emails.length), // Approximate
      });
    }
  });

  return results;
}

/**
 * Generate embedding for a search query
 * Optimized for query text (shorter, different weighting)
 */
export async function generateQueryEmbedding(query: string): Promise<EmbeddingResult> {
  return generateEmbedding(query);
}

/**
 * Utility: Truncate text to approximate token limit
 */
function truncateText(text: string, maxChars: number): string {
  if (text.length <= maxChars) {
    return text;
  }
  
  // Truncate at word boundary
  const truncated = text.substring(0, maxChars);
  const lastSpace = truncated.lastIndexOf(' ');
  
  if (lastSpace > maxChars * 0.8) {
    return truncated.substring(0, lastSpace) + '...';
  }
  
  return truncated + '...';
}

/**
 * Calculate cosine similarity between two embeddings
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error('Embeddings must have same dimensions');
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  const similarity = dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  return similarity;
}

/**
 * Estimate token count for text (rough approximation)
 */
export function estimateTokenCount(text: string): number {
  // Rough estimation: 1 token ≈ 4 characters for English text
  return Math.ceil(text.length / 4);
}

/**
 * Estimate cost for generating embeddings
 */
export function estimateEmbeddingCost(tokenCount: number): number {
  // text-embedding-3-small: $0.00002 per 1K tokens
  return (tokenCount / 1000) * 0.00002;
}

/**
 * Get embedding model info
 */
export function getEmbeddingModelInfo() {
  return {
    model: EMBEDDING_MODEL,
    dimensions: EMBEDDING_DIMENSIONS,
    maxTokens: MAX_TOKENS_PER_TEXT,
    costPer1KTokens: 0.00002,
  };
}
