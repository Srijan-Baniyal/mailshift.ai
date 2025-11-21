import { db } from '@/database/client';
import { emailMessages, emailContent } from '@/database/schema';
import { eq, and, sql, desc, asc, gte, lte } from 'drizzle-orm';

/**
 * Vector Search Service for Phase 4: Graph RAG
 * 
 * Performs semantic similarity search using pgvector extension.
 * Supports filtering, ranking, and pagination.
 */

export interface VectorSearchResult {
  messageId: number;
  accountId: number;
  similarity: number;
  subject: string | null;
  snippet: string | null;
  senderEmail: string | null;
  senderName: string | null;
  dateSent: Date | null;
  gmailMessageId: string | null;
}

export interface VectorSearchOptions {
  accountId: number;
  limit?: number;
  minSimilarity?: number;
  dateRange?: {
    start?: Date;
    end?: Date;
  };
  senderFilter?: string;
  includeArchived?: boolean;
}

/**
 * Search for similar emails using vector similarity
 */
export async function searchSimilarEmails(
  queryEmbedding: number[],
  options: VectorSearchOptions
): Promise<VectorSearchResult[]> {
  const {
    accountId,
    limit = 10,
    minSimilarity = 0.7,
    dateRange,
    senderFilter,
  } = options;

  try {
    // Build the SQL query using pgvector's cosine distance operator (<=>)
    // Note: cosine distance = 1 - cosine similarity
    const query = sql`
      SELECT 
        em.id as message_id,
        em.account_id,
        (1 - (em.embedding <=> ${sql.raw(`'[${queryEmbedding.join(',')}]'`)}::vector)) as similarity,
        em.subject,
        em.snippet,
        em.sender_email,
        em.sender_name,
        em.date_sent,
        em.gmail_message_id
      FROM email_messages em
      WHERE 
        em.account_id = ${accountId}
        AND em.embedding IS NOT NULL
        AND (1 - (em.embedding <=> ${sql.raw(`'[${queryEmbedding.join(',')}]'`)}::vector)) >= ${minSimilarity}
        ${dateRange?.start ? sql`AND em.date_sent >= ${dateRange.start}` : sql``}
        ${dateRange?.end ? sql`AND em.date_sent <= ${dateRange.end}` : sql``}
        ${senderFilter ? sql`AND em.sender_email ILIKE ${`%${senderFilter}%`}` : sql``}
      ORDER BY similarity DESC
      LIMIT ${limit}
    `;

    const results = await db.execute(query);
    
    return results.rows.map((row: any) => ({
      messageId: row.message_id,
      accountId: row.account_id,
      similarity: parseFloat(row.similarity),
      subject: row.subject,
      snippet: row.snippet,
      senderEmail: row.sender_email,
      senderName: row.sender_name,
      dateSent: row.date_sent ? new Date(row.date_sent) : null,
      gmailMessageId: row.gmail_message_id,
    }));
  } catch (error) {
    console.error('Vector search error:', error);
    throw new Error(`Vector search failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Search with multiple query embeddings and merge results
 * Useful for multi-aspect queries
 */
export async function searchSimilarEmailsMulti(
  queryEmbeddings: number[][],
  options: VectorSearchOptions
): Promise<VectorSearchResult[]> {
  if (queryEmbeddings.length === 0) {
    return [];
  }

  // Search with each embedding
  const allResults = await Promise.all(
    queryEmbeddings.map(embedding => 
      searchSimilarEmails(embedding, { ...options, limit: options.limit || 20 })
    )
  );

  // Merge and deduplicate results
  const resultMap = new Map<number, VectorSearchResult>();
  
  allResults.forEach(results => {
    results.forEach(result => {
      const existing = resultMap.get(result.messageId);
      if (!existing || result.similarity > existing.similarity) {
        resultMap.set(result.messageId, result);
      }
    });
  });

  // Sort by similarity and limit
  return Array.from(resultMap.values())
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, options.limit || 10);
}

/**
 * Get emails with embedding for processing
 */
export async function getEmailsWithoutEmbedding(
  accountId: number,
  limit = 100
): Promise<Array<{
  id: number;
  subject: string;
  bodyPreview: string | null;
  snippet: string | null;
}>> {
  try {
    const results = await db
      .select({
        id: emailMessages.id,
        subject: emailMessages.subject,
        bodyPreview: emailMessages.bodyPreview,
        snippet: emailMessages.snippet,
      })
      .from(emailMessages)
      .where(
        and(
          eq(emailMessages.accountId, accountId),
          sql`${emailMessages.embeddingGeneratedAt} IS NULL`
        )
      )
      .limit(limit)
      .orderBy(desc(emailMessages.dateSent));

    return results.map(r => ({
      id: r.id,
      subject: r.subject || 'No Subject',
      bodyPreview: r.bodyPreview,
      snippet: r.snippet,
    }));
  } catch (error) {
    console.error('Error fetching emails without embedding:', error);
    throw error;
  }
}

/**
 * Get email content for embedding generation
 */
export async function getEmailContentForEmbedding(
  messageId: number
): Promise<{
  subject: string;
  textContent: string | null;
  snippet: string | null;
} | null> {
  try {
    const result = await db
      .select({
        subject: emailMessages.subject,
        snippet: emailMessages.snippet,
        textContent: emailContent.textContent,
      })
      .from(emailMessages)
      .leftJoin(emailContent, eq(emailMessages.id, emailContent.messageId))
      .where(eq(emailMessages.id, messageId))
      .limit(1);

    if (result.length === 0) {
      return null;
    }

    return {
      subject: result[0].subject || 'No Subject',
      textContent: result[0].textContent,
      snippet: result[0].snippet,
    };
  } catch (error) {
    console.error('Error fetching email content:', error);
    return null;
  }
}

/**
 * Store embedding for an email
 */
export async function storeEmailEmbedding(
  messageId: number,
  embedding: number[],
  model: string
): Promise<void> {
  try {
    // Convert embedding array to PostgreSQL vector format
    const vectorString = `[${embedding.join(',')}]`;
    
    await db.execute(sql`
      UPDATE email_messages
      SET 
        embedding = ${sql.raw(`'${vectorString}'::vector`)},
        embedding_model = ${model},
        embedding_generated_at = NOW()
      WHERE id = ${messageId}
    `);
  } catch (error) {
    console.error(`Error storing embedding for message ${messageId}:`, error);
    throw error;
  }
}

/**
 * Batch store embeddings for multiple emails
 */
export async function storeEmailEmbeddingsBatch(
  embeddings: Map<number, { embedding: number[]; model: string }>
): Promise<{ success: number; failed: number }> {
  let success = 0;
  let failed = 0;

  // Process in batches of 50 to avoid overwhelming the database
  const entries = Array.from(embeddings.entries());
  const batchSize = 50;

  for (let i = 0; i < entries.length; i += batchSize) {
    const batch = entries.slice(i, i + batchSize);
    
    await Promise.allSettled(
      batch.map(async ([messageId, { embedding, model }]) => {
        try {
          await storeEmailEmbedding(messageId, embedding, model);
          success++;
        } catch (error) {
          console.error(`Failed to store embedding for message ${messageId}:`, error);
          failed++;
        }
      })
    );
  }

  return { success, failed };
}

/**
 * Get embedding coverage statistics for an account
 */
export async function getEmbeddingCoverage(accountId: number): Promise<{
  totalMessages: number;
  embeddedMessages: number;
  coveragePercentage: number;
  oldestEmbedding: Date | null;
  newestEmbedding: Date | null;
}> {
  try {
    const result = await db.execute(sql`
      SELECT 
        COUNT(*) as total_messages,
        COUNT(embedding) as embedded_messages,
        ROUND((COUNT(embedding)::numeric / NULLIF(COUNT(*), 0)) * 100, 2) as coverage_percentage,
        MIN(embedding_generated_at) as oldest_embedding,
        MAX(embedding_generated_at) as newest_embedding
      FROM email_messages
      WHERE account_id = ${accountId}
    `);

    const row = result.rows[0] as any;

    return {
      totalMessages: parseInt(row.total_messages || '0'),
      embeddedMessages: parseInt(row.embedded_messages || '0'),
      coveragePercentage: parseFloat(row.coverage_percentage || '0'),
      oldestEmbedding: row.oldest_embedding ? new Date(row.oldest_embedding) : null,
      newestEmbedding: row.newest_embedding ? new Date(row.newest_embedding) : null,
    };
  } catch (error) {
    console.error('Error getting embedding coverage:', error);
    return {
      totalMessages: 0,
      embeddedMessages: 0,
      coveragePercentage: 0,
      oldestEmbedding: null,
      newestEmbedding: null,
    };
  }
}

/**
 * Find emails similar to a given email
 */
export async function findSimilarToEmail(
  messageId: number,
  options: Omit<VectorSearchOptions, 'accountId'>
): Promise<VectorSearchResult[]> {
  try {
    // Get the embedding of the source email
    const result = await db.execute(sql`
      SELECT embedding, account_id
      FROM email_messages
      WHERE id = ${messageId} AND embedding IS NOT NULL
      LIMIT 1
    `);

    if (result.rows.length === 0) {
      throw new Error('Email not found or has no embedding');
    }

    const row = result.rows[0] as any;
    const embedding = row.embedding;
    const accountId = row.account_id;

    // Search for similar emails
    return searchSimilarEmails(embedding, {
      ...options,
      accountId,
    });
  } catch (error) {
    console.error('Error finding similar emails:', error);
    throw error;
  }
}

/**
 * Calculate similarity distribution for an account
 * Useful for tuning the minimum similarity threshold
 */
export async function getSimilarityDistribution(
  accountId: number,
  sampleSize = 100
): Promise<{
  mean: number;
  median: number;
  stdDev: number;
  min: number;
  max: number;
}> {
  try {
    // Sample random pairs and calculate their similarities
    const result = await db.execute(sql`
      WITH random_sample AS (
        SELECT embedding
        FROM email_messages
        WHERE account_id = ${accountId} 
          AND embedding IS NOT NULL
        ORDER BY RANDOM()
        LIMIT ${sampleSize}
      ),
      similarities AS (
        SELECT 
          (1 - (a.embedding <=> b.embedding)) as similarity
        FROM random_sample a
        CROSS JOIN random_sample b
        WHERE a.embedding <> b.embedding
        LIMIT 1000
      )
      SELECT 
        AVG(similarity) as mean,
        PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY similarity) as median,
        STDDEV(similarity) as std_dev,
        MIN(similarity) as min,
        MAX(similarity) as max
      FROM similarities
    `);

    const row = result.rows[0] as any;

    return {
      mean: parseFloat(row.mean || '0'),
      median: parseFloat(row.median || '0'),
      stdDev: parseFloat(row.std_dev || '0'),
      min: parseFloat(row.min || '0'),
      max: parseFloat(row.max || '1'),
    };
  } catch (error) {
    console.error('Error calculating similarity distribution:', error);
    return {
      mean: 0,
      median: 0,
      stdDev: 0,
      min: 0,
      max: 1,
    };
  }
}
