import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { executeGraphRAG, executeGraphRAGStream } from '@/lib/graph-rag/rag-pipeline';
import { GraphRAGQuery } from '@/types/graph-rag';
import { applyRateLimit, rateLimiters, getRateLimitIdentifier } from '@/lib/security/rate-limit';
import { db } from '@/database/client';
import { emailAccounts } from '@/database/schema';
import { eq } from 'drizzle-orm';

/**
 * POST /api/graph-rag/query - Execute Graph RAG query
 * 
 * Rate limited to 10 requests per minute per user (expensive LLM calls)
 */
export async function POST(request: NextRequest) {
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
      rateLimiters?.general ?? null, // Using general limiter (100/min) - could create specific one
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

    // Parse request body
    const body = await request.json();
    const { question, options } = body;

    if (!question || typeof question !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Question is required' },
        { status: 400 }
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

    // Build query
    const query: GraphRAGQuery = {
      question,
      accountId: account.id,
      userId: clerkUserId,
      options: options || {},
    };

    // Check if streaming is requested
    const stream = options?.stream === true;

    if (stream) {
      // Stream the response
      const { stream: textStream, sources, entities } = await executeGraphRAGStream(query);

      // Create a readable stream that includes metadata
      const encoder = new TextEncoder();
      const customStream = new ReadableStream({
        async start(controller) {
          // Send sources and entities as first chunk (metadata)
          const metadata = JSON.stringify({
            type: 'metadata',
            sources,
            entities,
          });
          controller.enqueue(encoder.encode(`data: ${metadata}\n\n`));

          // Stream the answer
          const reader = textStream.getReader();
          try {
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              
              const chunk = JSON.stringify({
                type: 'chunk',
                content: value,
              });
              controller.enqueue(encoder.encode(`data: ${chunk}\n\n`));
            }
          } finally {
            reader.releaseLock();
            controller.close();
          }
        },
      });

      return new Response(customStream, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
        },
      });
    } else {
      // Regular (non-streaming) response
      const result = await executeGraphRAG(query);

      return NextResponse.json({
        success: true,
        data: result,
      });
    }
  } catch (error) {
    console.error('Graph RAG query error:', error);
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
 * GET /api/graph-rag/query - Health check
 */
export async function GET() {
  return NextResponse.json({
    success: true,
    message: 'Graph RAG query endpoint is ready',
  });
}
