import { db } from '@/database/client';
import { emailMessages, emailContent } from '@/database/schema';
import { eq, and, sql, or, ilike } from 'drizzle-orm';

/**
 * Keyword Search Service
 * 
 * Traditional keyword-based search to complement vector and graph search.
 * Uses PostgreSQL full-text search and LIKE queries for entity matching.
 */

export interface KeywordMatch {
  term: string;
  field: 'subject' | 'body' | 'sender';
  context: string; // Surrounding text
  position: number;
}

export interface KeywordSearchResult {
  messageId: number;
  accountId: number;
  score: number;
  subject: string | null;
  snippet: string | null;
  senderEmail: string | null;
  senderName: string | null;
  dateSent: Date | null;
  matches: KeywordMatch[];
}

export interface KeywordSearchOptions {
  accountId: number;
  limit?: number;
  searchSubject?: boolean;
  searchBody?: boolean;
  searchSender?: boolean;
  caseSensitive?: boolean;
  exactMatch?: boolean;
}

/**
 * Extract keywords from query
 * Handles quoted phrases and individual words
 */
export function extractKeywords(query: string): {
  phrases: string[];
  words: string[];
} {
  const phrases: string[] = [];
  const words: string[] = [];

  // Extract quoted phrases
  const quoteRegex = /"([^"]+)"/g;
  let match;
  while ((match = quoteRegex.exec(query)) !== null) {
    phrases.push(match[1]);
  }

  // Remove quotes and extract individual words
  const remaining = query.replace(/"[^"]+"/g, '').trim();
  if (remaining) {
    const individualWords = remaining
      .split(/\s+/)
      .filter(word => word.length > 2) // Ignore very short words
      .filter(word => !isStopWord(word));
    words.push(...individualWords);
  }

  return { phrases, words };
}

/**
 * Check if word is a common stop word
 */
function isStopWord(word: string): boolean {
  const stopWords = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
    'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'were', 'been',
    'be', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'should',
    'could', 'can', 'may', 'might', 'must', 'shall'
  ]);
  return stopWords.has(word.toLowerCase());
}

/**
 * Perform keyword search on emails
 */
export async function searchByKeywords(
  query: string,
  options: KeywordSearchOptions
): Promise<KeywordSearchResult[]> {
  const {
    accountId,
    limit = 20,
    searchSubject = true,
    searchBody = true,
    searchSender = true,
    caseSensitive = false,
    exactMatch = false,
  } = options;

  const { phrases, words } = extractKeywords(query);
  const allTerms = [...phrases, ...words];

  if (allTerms.length === 0) {
    return [];
  }

  try {
    // Build search conditions
    const conditions: any[] = [];

    allTerms.forEach(term => {
      const termConditions: any[] = [];
      const searchTerm = exactMatch ? term : `%${term}%`;

      if (searchSubject) {
        termConditions.push(
          caseSensitive
            ? sql`${emailMessages.subject} LIKE ${searchTerm}`
            : sql`${emailMessages.subject} ILIKE ${searchTerm}`
        );
      }

      if (searchBody) {
        termConditions.push(
          caseSensitive
            ? sql`${emailMessages.bodyPreview} LIKE ${searchTerm}`
            : sql`${emailMessages.bodyPreview} ILIKE ${searchTerm}`
        );
      }

      if (searchSender) {
        termConditions.push(
          caseSensitive
            ? sql`${emailMessages.senderEmail} LIKE ${searchTerm}`
            : sql`${emailMessages.senderName} LIKE ${searchTerm}`
        );
      }

      if (termConditions.length > 0) {
        conditions.push(or(...termConditions));
      }
    });

    if (conditions.length === 0) {
      return [];
    }

    // Execute search
    const results = await db
      .select({
        id: emailMessages.id,
        accountId: emailMessages.accountId,
        subject: emailMessages.subject,
        snippet: emailMessages.snippet,
        bodyPreview: emailMessages.bodyPreview,
        senderEmail: emailMessages.senderEmail,
        senderName: emailMessages.senderName,
        dateSent: emailMessages.dateSent,
      })
      .from(emailMessages)
      .where(
        and(
          eq(emailMessages.accountId, accountId),
          or(...conditions)
        )
      )
      .limit(limit)
      .orderBy(sql`${emailMessages.dateSent} DESC`);

    // Calculate scores and extract matches
    return results.map(result => {
      const matches = extractMatches(result, allTerms);
      const score = calculateKeywordScore(matches, allTerms.length);

      return {
        messageId: result.id,
        accountId: result.accountId,
        score,
        subject: result.subject,
        snippet: result.snippet,
        senderEmail: result.senderEmail,
        senderName: result.senderName,
        dateSent: result.dateSent,
        matches,
      };
    });
  } catch (error) {
    console.error('Keyword search error:', error);
    return [];
  }
}

/**
 * Extract keyword matches with context
 */
function extractMatches(
  email: {
    subject: string | null;
    bodyPreview: string | null;
    senderEmail: string | null;
    senderName: string | null;
  },
  terms: string[]
): KeywordMatch[] {
  const matches: KeywordMatch[] = [];

  terms.forEach(term => {
    const lowerTerm = term.toLowerCase();

    // Check subject
    if (email.subject) {
      const lowerSubject = email.subject.toLowerCase();
      const index = lowerSubject.indexOf(lowerTerm);
      if (index !== -1) {
        matches.push({
          term,
          field: 'subject',
          context: extractContext(email.subject, index, term.length),
          position: index,
        });
      }
    }

    // Check body
    if (email.bodyPreview) {
      const lowerBody = email.bodyPreview.toLowerCase();
      let index = lowerBody.indexOf(lowerTerm);
      // Find first occurrence
      if (index !== -1) {
        matches.push({
          term,
          field: 'body',
          context: extractContext(email.bodyPreview, index, term.length),
          position: index,
        });
      }
    }

    // Check sender
    const senderText = `${email.senderName || ''} ${email.senderEmail || ''}`;
    const lowerSender = senderText.toLowerCase();
    const senderIndex = lowerSender.indexOf(lowerTerm);
    if (senderIndex !== -1) {
      matches.push({
        term,
        field: 'sender',
        context: senderText.trim(),
        position: senderIndex,
      });
    }
  });

  return matches;
}

/**
 * Extract context around a match
 */
function extractContext(text: string, position: number, length: number, contextSize = 50): string {
  const start = Math.max(0, position - contextSize);
  const end = Math.min(text.length, position + length + contextSize);
  
  let context = text.substring(start, end);
  
  // Add ellipsis if truncated
  if (start > 0) {
    context = '...' + context;
  }
  if (end < text.length) {
    context = context + '...';
  }
  
  return context.trim();
}

/**
 * Calculate keyword relevance score
 */
function calculateKeywordScore(matches: KeywordMatch[], totalTerms: number): number {
  if (matches.length === 0) return 0;

  let score = 0;

  // Base score: percentage of terms matched
  const uniqueTerms = new Set(matches.map(m => m.term.toLowerCase())).size;
  const termCoverage = uniqueTerms / totalTerms;
  score += termCoverage * 0.5;

  // Bonus for subject matches (more relevant)
  const subjectMatches = matches.filter(m => m.field === 'subject').length;
  score += (subjectMatches / matches.length) * 0.3;

  // Bonus for multiple matches of same term (indicates importance)
  const termCounts = new Map<string, number>();
  matches.forEach(m => {
    const term = m.term.toLowerCase();
    termCounts.set(term, (termCounts.get(term) || 0) + 1);
  });
  const maxOccurrences = Math.max(...Array.from(termCounts.values()));
  if (maxOccurrences > 1) {
    score += Math.min(0.2, maxOccurrences * 0.05);
  }

  return Math.min(1.0, score);
}

/**
 * Search for exact phrase in emails
 */
export async function searchByPhrase(
  phrase: string,
  accountId: number,
  limit = 20
): Promise<KeywordSearchResult[]> {
  return searchByKeywords(phrase, {
    accountId,
    limit,
    exactMatch: false,
    searchSubject: true,
    searchBody: true,
    searchSender: false,
  });
}

/**
 * Search for sender by name or email
 */
export async function searchBySender(
  sender: string,
  accountId: number,
  limit = 50
): Promise<KeywordSearchResult[]> {
  return searchByKeywords(sender, {
    accountId,
    limit,
    searchSubject: false,
    searchBody: false,
    searchSender: true,
  });
}

/**
 * Explain keyword search result
 */
export function explainKeywordResult(result: KeywordSearchResult): string {
  const matchSummary = result.matches
    .map(m => `"${m.term}" in ${m.field}`)
    .join(', ');

  return `
Keyword Match Score: ${result.score.toFixed(3)}
Subject: ${result.subject || 'Unknown'}
Matches: ${matchSummary}
Total matches: ${result.matches.length}

Sample contexts:
${result.matches.slice(0, 3).map(m => `  - ${m.field}: ${m.context}`).join('\n')}
`.trim();
}
