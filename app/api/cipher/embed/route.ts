import { auth } from '@clerk/nextjs/server';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/database/client';
import { emailMessages, emailContent, emailAccounts } from '@/database/schema';
import { eq, and, sql } from 'drizzle-orm';
import { generateEmailEmbeddingsBatch } from '@/lib/graph-rag/embedding-service';
import { storeEmailEmbeddingsBatch } from '@/lib/graph-rag/vector-search';

/**
 * Phase 4: Embedding Generation Endpoint
 * 
 * Generates embeddings for emails that don't have them yet
 * Used for batch processing and backfilling
 */

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please sign in' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { limit = 100 } = body;

    // Get user's email account
    const accounts = await db
      .select()
      .from(emailAccounts)
      .where(eq(emailAccounts.clerkUserId, userId))
      .limit(1);

    if (accounts.length === 0) {
      return NextResponse.json(
        { error: 'No email account found' },
        { status: 404 }
      );
    }

    const accountId = accounts[0].id;

    console.log(`📊 Generating embeddings for account ${accountId}, limit: ${limit}`);

    // Get emails without embeddings
    const emailsToProcess = await db
      .select({
        id: emailMessages.id,
        subject: emailMessages.subject,
        snippet: emailMessages.snippet,
        bodyPreview: emailMessages.bodyPreview,
        textContent: emailContent.textContent,
      })
      .from(emailMessages)
      .leftJoin(emailContent, eq(emailMessages.id, emailContent.messageId))
      .where(
        and(
          eq(emailMessages.accountId, accountId),
          sql`${emailMessages.embeddingGeneratedAt} IS NULL`
        )
      )
      .limit(limit);

    if (emailsToProcess.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'All emails already have embeddings',
        processed: 0,
        total: 0,
      });
    }

    console.log(`⚙️  Processing ${emailsToProcess.length} emails...`);

    // Prepare emails for batch embedding
    const emailsForEmbedding = emailsToProcess.map(email => ({
      id: email.id,
      subject: email.subject || 'No subject',
      bodyText: email.textContent || email.bodyPreview || email.snippet || '',
      snippet: email.snippet || undefined,
    }));

    // Generate embeddings in batch
    const embeddingResults = await generateEmailEmbeddingsBatch(emailsForEmbedding);

    // Prepare for batch storage
    const embeddingsToStore = new Map<number, { embedding: number[]; model: string }>();
    embeddingResults.forEach((result, id) => {
      embeddingsToStore.set(Number(id), {
        embedding: result.embedding,
        model: result.model,
      });
    });

    // Store embeddings in database
    const { success, failed } = await storeEmailEmbeddingsBatch(embeddingsToStore);

    console.log(`✅ Embedding generation complete: ${success} succeeded, ${failed} failed`);

    return NextResponse.json({
      success: true,
      processed: success,
      failed,
      total: emailsToProcess.length,
      message: `Successfully generated embeddings for ${success} emails`,
    });
  } catch (error) {
    console.error('Embedding generation error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

/**
 * GET endpoint to check embedding coverage
 */
export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please sign in' },
        { status: 401 }
      );
    }

    // Get user's email account
    const accounts = await db
      .select()
      .from(emailAccounts)
      .where(eq(emailAccounts.clerkUserId, userId))
      .limit(1);

    if (accounts.length === 0) {
      return NextResponse.json(
        { error: 'No email account found' },
        { status: 404 }
      );
    }

    const accountId = accounts[0].id;

    // Get coverage statistics
    const result = await db.execute(sql`
      SELECT 
        COUNT(*) as total_messages,
        COUNT(embedding) as embedded_messages,
        ROUND((COUNT(embedding)::numeric / NULLIF(COUNT(*), 0)) * 100, 2) as coverage_percentage,
        MIN(embedding_generated_at) as first_embedded_at,
        MAX(embedding_generated_at) as last_embedded_at
      FROM email_messages
      WHERE account_id = ${accountId}
    `);

    const stats = result.rows[0] as any;

    return NextResponse.json({
      success: true,
      coverage: {
        totalMessages: parseInt(stats.total_messages || '0'),
        embeddedMessages: parseInt(stats.embedded_messages || '0'),
        coveragePercentage: parseFloat(stats.coverage_percentage || '0'),
        firstEmbeddedAt: stats.first_embedded_at,
        lastEmbeddedAt: stats.last_embedded_at,
      },
    });
  } catch (error) {
    console.error('Coverage check error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
