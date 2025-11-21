import { auth } from '@clerk/nextjs/server';
import { createOpenAI } from '@ai-sdk/openai';
import { generateText } from 'ai';
import { NextRequest, NextResponse } from 'next/server';
import { performHybridRetrieval } from '@/lib/graph-rag/hybrid-retrieval';
import { db } from '@/database/client';
import { emailMessages, emailContent, emailAccounts } from '@/database/schema';
import { eq, inArray } from 'drizzle-orm';

const openai = createOpenAI({
  apiKey: process.env.OPENAI_API_KEY as string,
});

/**
 * Phase 4: Graph RAG Query Endpoint
 * 
 * Natural language queries over email knowledge graph
 * Combines vector search + graph retrieval + LLM generation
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
    const { query, limit = 10, dateRange } = body;

    if (!query || typeof query !== 'string' || query.trim().length === 0) {
      return NextResponse.json(
        { error: 'Query is required' },
        { status: 400 }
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

    console.log(`🔍 Graph RAG query from user ${userId}: "${query}"`);

    // Perform hybrid retrieval (vector + graph)
    const searchResults = await performHybridRetrieval(query, {
      accountId,
      limit,
      dateRange,
    });

    if (searchResults.length === 0) {
      return NextResponse.json({
        success: true,
        answer: "I couldn't find any relevant emails matching your query. Try rephrasing your question or asking about different topics.",
        sources: [],
        confidence: 'low',
        suggestedFollowups: [],
      });
    }

    // Fetch full email content for top results
    const messageIds = searchResults.map(r => r.messageId);
    const emails = await db
      .select({
        id: emailMessages.id,
        subject: emailMessages.subject,
        snippet: emailMessages.snippet,
        senderEmail: emailMessages.senderEmail,
        senderName: emailMessages.senderName,
        dateSent: emailMessages.dateSent,
        bodyPreview: emailMessages.bodyPreview,
        textContent: emailContent.textContent,
      })
      .from(emailMessages)
      .leftJoin(emailContent, eq(emailMessages.id, emailContent.messageId))
      .where(inArray(emailMessages.id, messageIds));

    // Build context for LLM
    const context = buildContext(query, searchResults, emails);

    // Generate answer using GPT-4o
    const { text } = await generateText({
      model: openai('gpt-4o'),
      system: `You are an AI assistant that helps users find information in their emails. 
      
Your task is to answer questions based ONLY on the provided email context. 
      
Guidelines:
- Be accurate and cite specific emails when making claims
- If information isn't in the emails, say "I don't have information about that in your emails"
- Be concise but thorough
- Use markdown formatting
- Always cite sources like: "According to the email from [Sender] on [Date]..."
- If multiple emails discuss the same topic, synthesize the information

Format your response with:
1. Direct answer to the question
2. Supporting details from emails (with citations)
3. Any caveats or limitations`,
      prompt: context,
      temperature: 0.3,
      maxTokens: 1500,
    });

    // Prepare sources
    const sources = searchResults.slice(0, 5).map((result, idx) => {
      const email = emails.find(e => e.id === result.messageId);
      return {
        emailId: result.messageId,
        subject: email?.subject || result.subject || 'No subject',
        from: email?.senderEmail || result.senderEmail || 'Unknown',
        date: email?.dateSent || result.dateSent,
        snippet: email?.snippet || result.snippet || '',
        relevanceScore: result.score,
        matchedEntities: result.matchedEntities,
      };
    });

    // Determine confidence based on search results
    const confidence = determineConfidence(searchResults, emails);

    // Generate follow-up suggestions
    const suggestedFollowups = generateFollowups(query, searchResults);

    console.log(`✅ Generated answer with ${sources.length} sources (confidence: ${confidence})`);

    return NextResponse.json({
      success: true,
      answer: text,
      sources,
      confidence,
      suggestedFollowups,
      metadata: {
        totalEmailsSearched: searchResults.length,
        vectorResults: searchResults.filter(r => r.vectorScore > 0).length,
        graphResults: searchResults.filter(r => r.graphScore > 0).length,
      },
    });
  } catch (error) {
    console.error('Graph RAG query error:', error);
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
 * Build context for LLM from search results and emails
 */
function buildContext(
  query: string,
  searchResults: any[],
  emails: any[]
): string {
  const emailContexts = searchResults.slice(0, 10).map((result, idx) => {
    const email = emails.find(e => e.id === result.messageId);
    if (!email) return null;

    const content = email.textContent || email.bodyPreview || email.snippet || '';
    const truncatedContent = content.substring(0, 1500); // Limit content length

    return `
Email ${idx + 1}:
From: ${email.senderName || email.senderEmail || 'Unknown'}
Date: ${email.dateSent ? new Date(email.dateSent).toLocaleDateString() : 'Unknown'}
Subject: ${email.subject || 'No subject'}
Relevance Score: ${result.score.toFixed(2)}
Matched Entities: ${result.matchedEntities.join(', ') || 'None'}

Content:
${truncatedContent}
---
`.trim();
  }).filter(Boolean).join('\n\n');

  return `
User Question: ${query}

Relevant Emails:
${emailContexts}

Based on the above emails, please answer the user's question.
  `.trim();
}

/**
 * Determine confidence level
 */
function determineConfidence(searchResults: any[], emails: any[]): 'high' | 'medium' | 'low' {
  if (searchResults.length === 0) return 'low';

  const avgScore = searchResults.reduce((sum, r) => sum + r.score, 0) / searchResults.length;
  const topScore = searchResults[0]?.score || 0;

  if (topScore > 0.7 && avgScore > 0.5) return 'high';
  if (topScore > 0.5 && avgScore > 0.3) return 'medium';
  return 'low';
}

/**
 * Generate follow-up question suggestions
 */
function generateFollowups(query: string, searchResults: any[]): string[] {
  const followups: string[] = [];
  
  // Extract common entities
  const allEntities = searchResults.flatMap(r => r.matchedEntities);
  const entityCounts = new Map<string, number>();
  allEntities.forEach(e => {
    entityCounts.set(e, (entityCounts.get(e) || 0) + 1);
  });

  const topEntities = Array.from(entityCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([entity]) => entity);

  // Generate suggestions based on entities
  if (topEntities.length > 0) {
    followups.push(`Tell me more about ${topEntities[0]}`);
  }
  if (topEntities.length > 1) {
    followups.push(`How do ${topEntities[0]} and ${topEntities[1]} relate?`);
  }

  followups.push('When was this last discussed?');
  followups.push('Who else was involved in this conversation?');

  return followups.slice(0, 4);
}
