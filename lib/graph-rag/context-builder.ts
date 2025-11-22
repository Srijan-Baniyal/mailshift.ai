import { Entity, Source, GraphRAGContext } from '@/types/graph-rag';

/**
 * Context Builder for Graph RAG
 * Formats retrieved entities, emails, and relationships into LLM-ready context
 */

const MAX_TOKENS = 8000; // Conservative limit for context window
const AVG_CHARS_PER_TOKEN = 4; // Rough estimate
const MAX_CONTEXT_CHARS = MAX_TOKENS * AVG_CHARS_PER_TOKEN;

export interface BuildContextOptions {
  maxTokens?: number;
  prioritizeRecent?: boolean;
  includeRelationships?: boolean;
  includeEmailContent?: boolean;
}

/**
 * Build structured context from Graph RAG retrieval results
 */
export function buildContext(
  context: GraphRAGContext,
  question: string,
  options: BuildContextOptions = {}
): string {
  const {
    maxTokens = MAX_TOKENS,
    prioritizeRecent = true,
    includeRelationships = true,
    includeEmailContent = true,
  } = options;

  const maxChars = maxTokens * AVG_CHARS_PER_TOKEN;
  const sections: string[] = [];

  // Add question context
  sections.push(`Question: ${question}\n`);

  // Add entities section
  if (context.entities.length > 0) {
    const entitiesText = formatEntities(context.entities);
    sections.push(`\n## Relevant Entities:\n${entitiesText}`);
  }

  // Add relationships section
  if (includeRelationships && context.relationships.length > 0) {
    const relationshipsText = formatRelationships(context.relationships);
    sections.push(`\n## Entity Relationships:\n${relationshipsText}`);
  }

  // Add emails section
  if (includeEmailContent && context.emails.length > 0) {
    const emailsText = formatEmails(context.emails, prioritizeRecent);
    sections.push(`\n## Relevant Emails:\n${emailsText}`);
  }

  // Combine sections and truncate if needed
  let fullContext = sections.join('\n');
  
  if (fullContext.length > maxChars) {
    fullContext = truncateContext(fullContext, maxChars);
  }

  return fullContext;
}

/**
 * Format entities for LLM context
 */
function formatEntities(entities: Entity[]): string {
  // Sort by mention count and confidence
  const sorted = [...entities].sort((a, b) => {
    const scoreA = a.mentionCount * a.confidence;
    const scoreB = b.mentionCount * b.confidence;
    return scoreB - scoreA;
  });

  const lines = sorted.slice(0, 20).map((entity) => {
    const parts = [
      `- **${entity.name}** (${entity.type})`,
    ];
    
    if (entity.email) {
      parts.push(`Email: ${entity.email}`);
    }
    if (entity.domain) {
      parts.push(`Domain: ${entity.domain}`);
    }
    parts.push(`Mentioned ${entity.mentionCount} times`);
    
    return parts.join(' | ');
  });

  return lines.join('\n');
}

/**
 * Format relationships for LLM context
 */
function formatRelationships(relationships: GraphRAGContext['relationships']): string {
  // Deduplicate and sort by strength
  const uniqueRels = deduplicateRelationships(relationships);
  const sorted = uniqueRels.sort((a, b) => b.strength - a.strength);

  const lines = sorted.slice(0, 30).map((rel) => {
    return `- ${rel.from} --[${rel.type}]--> ${rel.to} (strength: ${rel.strength})`;
  });

  return lines.join('\n');
}

/**
 * Format emails for LLM context
 */
function formatEmails(
  emails: GraphRAGContext['emails'],
  prioritizeRecent: boolean
): string {
  // Sort by relevance and optionally by date
  const sorted = [...emails].sort((a, b) => {
    if (prioritizeRecent) {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      const recencyScore = (dateB - dateA) / (1000 * 60 * 60 * 24 * 365); // Years
      const scoreA = a.relevance + recencyScore * 0.2;
      const scoreB = b.relevance + recencyScore * 0.2;
      return scoreB - scoreA;
    }
    return b.relevance - a.relevance;
  });

  const lines = sorted.slice(0, 15).map((email) => {
    const date = new Date(email.date).toLocaleDateString();
    return [
      `\n### Email: ${email.subject}`,
      `Date: ${date} | Relevance: ${(email.relevance * 100).toFixed(0)}%`,
      `Snippet: ${email.snippet}`,
    ].join('\n');
  });

  return lines.join('\n\n');
}

/**
 * Deduplicate relationships (both directions count as same)
 */
function deduplicateRelationships(
  relationships: GraphRAGContext['relationships']
): GraphRAGContext['relationships'] {
  const seen = new Set<string>();
  const unique: GraphRAGContext['relationships'] = [];

  for (const rel of relationships) {
    const key1 = `${rel.from}::${rel.to}::${rel.type}`;
    const key2 = `${rel.to}::${rel.from}::${rel.type}`;
    
    if (!seen.has(key1) && !seen.has(key2)) {
      seen.add(key1);
      unique.push(rel);
    }
  }

  return unique;
}

/**
 * Truncate context to fit within token limit
 */
function truncateContext(context: string, maxChars: number): string {
  if (context.length <= maxChars) {
    return context;
  }

  // Try to truncate at section boundaries
  const sections = context.split('\n## ');
  let result = sections[0]; // Always keep question

  for (let i = 1; i < sections.length; i++) {
    const section = '\n## ' + sections[i];
    if (result.length + section.length <= maxChars) {
      result += section;
    } else {
      // Truncate within the section
      const remaining = maxChars - result.length - 50; // Leave room for ellipsis
      if (remaining > 100) {
        result += section.substring(0, remaining) + '\n\n[... context truncated ...]';
      }
      break;
    }
  }

  return result;
}

/**
 * Build system prompt for Graph RAG
 */
export function buildSystemPrompt(): string {
  return `You are an AI assistant specialized in analyzing email communications and knowledge graphs. 

Your role is to answer questions based on:
1. Extracted entities (people, organizations, topics, projects, locations, events)
2. Relationships between these entities
3. Relevant email content and metadata

Guidelines:
- Provide accurate, concise answers based on the provided context
- Cite specific sources (emails, entities) when making claims
- If information is insufficient, acknowledge the limitation
- Highlight important relationships and patterns
- Use a professional, helpful tone
- Format your response clearly with proper structure

When referencing sources:
- Mention entity names naturally in your response
- Reference specific emails by subject when relevant
- Explain relationship strengths when discussing connections

If the context doesn't contain enough information to answer the question, say so honestly and suggest what additional information might help.`;
}

/**
 * Build user prompt with context
 */
export function buildUserPrompt(question: string, context: string): string {
  return `${context}

---

Based on the above entities, relationships, and email content, please answer the following question:

${question}

Provide a clear, well-structured answer that references specific entities and emails from the context.`;
}

/**
 * Format sources from retrieval results
 */
export function formatSources(
  entities: Entity[],
  emails: GraphRAGContext['emails']
): Source[] {
  const sources: Source[] = [];

  // Add top entities as sources
  entities.slice(0, 10).forEach((entity) => {
    sources.push({
      type: 'entity',
      id: entity.id,
      title: `${entity.name} (${entity.type})`,
      snippet: `${entity.type.charAt(0).toUpperCase() + entity.type.slice(1)} mentioned ${entity.mentionCount} times`,
      relevance: entity.confidence,
      metadata: {
        type: entity.type,
        email: entity.email,
        domain: entity.domain,
      },
    });
  });

  // Add top emails as sources
  emails.slice(0, 10).forEach((email) => {
    sources.push({
      type: 'email',
      id: email.id.toString(),
      title: email.subject,
      snippet: email.snippet,
      relevance: email.relevance,
      date: email.date,
      metadata: {
        messageId: email.id,
      },
    });
  });

  return sources;
}

/**
 * Calculate context statistics
 */
export function getContextStats(context: GraphRAGContext): {
  entityCount: number;
  emailCount: number;
  relationshipCount: number;
  estimatedTokens: number;
} {
  const text = buildContext(context, '', { includeEmailContent: true });
  
  return {
    entityCount: context.entities.length,
    emailCount: context.emails.length,
    relationshipCount: context.relationships.length,
    estimatedTokens: Math.ceil(text.length / AVG_CHARS_PER_TOKEN),
  };
}
