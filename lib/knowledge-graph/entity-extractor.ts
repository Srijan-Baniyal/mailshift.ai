import { createOpenAI } from '@ai-sdk/openai';
import { generateText } from 'ai';

/**
 * Entity Extraction Service
 * 
 * Uses OpenAI to extract structured entities from email content:
 * - People (names, emails)
 * - Organizations (companies, institutions)
 * - Topics (keywords, subjects)
 * - Projects (initiatives, campaigns)
 * - Locations (places, addresses)
 * - Events (meetings, deadlines)
 */

export interface ExtractedEntity {
  type: 'person' | 'organization' | 'topic' | 'project' | 'location' | 'event';
  name: string;
  normalizedName: string;
  confidence: number; // 0-1
  context: string; // Where it was mentioned
  metadata?: Record<string, any>;
}

export interface EntityExtractionResult {
  entities: ExtractedEntity[];
  sentiment?: number; // -1 to 1
  language?: string;
  summary?: string;
}

const openai = createOpenAI({
  apiKey: process.env.OPENAI_API_KEY as string,
});

/**
 * Extract entities from email text using OpenAI
 */
export async function extractEntities(
  text: string,
  subject?: string
): Promise<EntityExtractionResult> {
  try {
    const prompt = `
Extract structured entities from this email. Return a JSON object with the following structure:
{
  "entities": [
    {
      "type": "person|organization|topic|project|location|event",
      "name": "exact name as it appears",
      "normalizedName": "standardized lowercase name",
      "confidence": 0.0-1.0,
      "context": "sentence or phrase where mentioned",
      "metadata": {}
    }
  ],
  "sentiment": -1 to 1 (negative to positive),
  "language": "en|es|fr|etc",
  "summary": "brief 1-line summary of email"
}

Rules:
1. Only extract clear, identifiable entities
2. For people: use full names if available, include email if present
3. For organizations: include domain/website if mentioned
4. For topics: extract key themes and subjects
5. For projects: identify initiative or campaign names
6. confidence > 0.7 for people, > 0.6 for others
7. Deduplicate similar entities

Subject: ${subject || 'No subject'}

Email Content:
${text.substring(0, 3000)}
`.trim();

    const response = await generateText({
      model: openai('gpt-4o-mini'),
      system: 'You are an expert at extracting structured entities from email content. Always return valid JSON.',
      prompt,
      temperature: 0.3,
    });

    let content = response.text;
    if (!content) {
      throw new Error('No response from OpenAI');
    }

    // Strip markdown code fences if present
    content = content.trim();
    if (content.startsWith('```')) {
      const lines = content.split('\n');
      // Remove first line (```json or ```) and last line (```)
      content = lines.slice(1, -1).join('\n');
    }

    const result = JSON.parse(content) as EntityExtractionResult;
    
    // Validate and normalize
    result.entities = (result.entities || [])
      .filter(e => e.confidence >= 0.5)
      .map(e => ({
        ...e,
        normalizedName: e.normalizedName || normalizeName(e.name)
      }));

    return result;
  } catch (error) {
    console.error('Entity extraction failed:', error);
    return {
      entities: [],
      sentiment: 0,
      language: 'en'
    };
  }
}

/**
 * Extract entities from email with sender/recipient info
 */
export async function extractEntitiesFromEmail(
  subject: string,
  body: string,
  senderEmail: string,
  senderName?: string,
  recipients?: Array<{ email: string; name?: string }>
): Promise<EntityExtractionResult> {
  // Extract from body
  const result = await extractEntities(body, subject);
  
  // Add sender as person entity if not already present
  if (senderEmail) {
    const senderExists = result.entities.some(
      e => e.type === 'person' && 
      (e.metadata?.email === senderEmail || e.name === senderName)
    );
    
    if (!senderExists) {
      result.entities.push({
        type: 'person',
        name: senderName || senderEmail,
        normalizedName: normalizeName(senderName || senderEmail),
        confidence: 1.0,
        context: 'Email sender',
        metadata: { email: senderEmail, role: 'sender' }
      });
    }
  }
  
  // Add recipients as person entities
  if (recipients && recipients.length > 0) {
    for (const recipient of recipients) {
      const recipientExists = result.entities.some(
        e => e.type === 'person' && 
        (e.metadata?.email === recipient.email || e.name === recipient.name)
      );
      
      if (!recipientExists) {
        result.entities.push({
          type: 'person',
          name: recipient.name || recipient.email,
          normalizedName: normalizeName(recipient.name || recipient.email),
          confidence: 1.0,
          context: 'Email recipient',
          metadata: { email: recipient.email, role: 'recipient' }
        });
      }
    }
  }
  
  // Extract organization from email domains
  const domains = extractDomains([
    senderEmail,
    ...(recipients || []).map(r => r.email)
  ]);
  
  for (const domain of domains) {
    const orgExists = result.entities.some(
      e => e.type === 'organization' && e.metadata?.domain === domain
    );
    
    if (!orgExists && !isCommonEmailProvider(domain)) {
      const orgName = domainToOrganizationName(domain);
      result.entities.push({
        type: 'organization',
        name: orgName,
        normalizedName: normalizeName(orgName),
        confidence: 0.7,
        context: 'Inferred from email domain',
        metadata: { domain }
      });
    }
  }
  
  return result;
}

/**
 * Batch extract entities from multiple emails
 */
export async function batchExtractEntities(
  emails: Array<{
    id: number;
    subject: string;
    body: string;
    senderEmail: string;
    senderName?: string;
    recipients?: Array<{ email: string; name?: string }>;
  }>
): Promise<Map<number, EntityExtractionResult>> {
  const results = new Map<number, EntityExtractionResult>();
  
  // Process in batches of 5 to avoid rate limits
  const batchSize = 5;
  for (let i = 0; i < emails.length; i += batchSize) {
    const batch = emails.slice(i, i + batchSize);
    
    const batchResults = await Promise.all(
      batch.map(async email => {
        const result = await extractEntitiesFromEmail(
          email.subject,
          email.body,
          email.senderEmail,
          email.senderName,
          email.recipients
        );
        return { id: email.id, result };
      })
    );
    
    batchResults.forEach(({ id, result }) => {
      results.set(id, result);
    });
    
    // Small delay between batches
    if (i + batchSize < emails.length) {
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }
  
  return results;
}

/**
 * Normalize entity name for deduplication
 */
function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s@.-]/g, '')
    .replace(/\s+/g, ' ');
}

/**
 * Extract domains from email addresses
 */
function extractDomains(emails: string[]): string[] {
  const domains = new Set<string>();
  
  for (const email of emails) {
    const match = email.match(/@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
    if (match) {
      domains.add(match[1].toLowerCase());
    }
  }
  
  return Array.from(domains);
}

/**
 * Check if domain is a common email provider
 */
function isCommonEmailProvider(domain: string): boolean {
  const commonProviders = [
    'gmail.com',
    'yahoo.com',
    'hotmail.com',
    'outlook.com',
    'icloud.com',
    'aol.com',
    'mail.com',
    'protonmail.com',
    'zoho.com'
  ];
  
  return commonProviders.includes(domain.toLowerCase());
}

/**
 * Convert domain to organization name
 */
function domainToOrganizationName(domain: string): string {
  // Remove common TLDs and capitalize
  const name = domain
    .replace(/\.(com|org|net|edu|gov|io|co)$/i, '')
    .replace(/\./g, ' ')
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
  
  return name;
}

/**
 * Extract topics from text using simpler keyword extraction
 * (Fallback if OpenAI fails)
 */
export function extractTopicsSimple(text: string): string[] {
  // Common stop words
  const stopWords = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
    'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'were', 'been',
    'be', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'should',
    'could', 'can', 'may', 'might', 'must', 'shall', 'this', 'that', 'these',
    'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they', 'them', 'their'
  ]);
  
  // Extract words
  const words = text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 3 && !stopWords.has(word));
  
  // Count frequency
  const frequency = new Map<string, number>();
  words.forEach(word => {
    frequency.set(word, (frequency.get(word) || 0) + 1);
  });
  
  // Return top 10 most frequent words
  return Array.from(frequency.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([word]) => word);
}
