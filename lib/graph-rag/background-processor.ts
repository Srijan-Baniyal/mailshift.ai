/**
 * Background GraphRAG Processor
 * 
 * Automatically processes emails for GraphRAG:
 * 1. Generates embeddings for emails without them
 * 2. Extracts entities and builds knowledge graph
 * 
 * Runs on app startup and periodically checks for new emails.
 */

import { db } from '@/database/client';
import { emailMessages, emailContent } from '@/database/schema';
import { eq, and, sql } from 'drizzle-orm';
import { generateEmailEmbeddingsBatch } from '@/lib/graph-rag/embedding-service';
import { storeEmailEmbeddingsBatch, getEmbeddingCoverage } from '@/lib/graph-rag/vector-search';
import { extractEntitiesFromEmail, batchExtractEntities } from '@/lib/knowledge-graph/entity-extractor';
import { processEmailForGraph } from '@/lib/knowledge-graph/neo4j-graph-service';

interface ProcessorStatus {
  isRunning: boolean;
  lastRun: Date | null;
  emailsProcessed: number;
  embeddingsGenerated: number;
  entitiesExtracted: number;
}

class GraphRAGProcessor {
  private status: ProcessorStatus = {
    isRunning: false,
    lastRun: null,
    emailsProcessed: 0,
    embeddingsGenerated: 0,
    entitiesExtracted: 0,
  };

  private processingInterval: NodeJS.Timeout | null = null;

  /**
   * Start the background processor
   */
  async start(intervalMinutes = 30) {
    console.log('🚀 Starting GraphRAG Background Processor...');
    
    // Initial processing
    await this.processEmails();
    
    // Set up periodic processing
    this.processingInterval = setInterval(
      () => this.processEmails(),
      intervalMinutes * 60 * 1000
    );
    
    console.log(`✅ GraphRAG Processor started (interval: ${intervalMinutes}min)`);
  }

  /**
   * Stop the background processor
   */
  stop() {
    if (this.processingInterval) {
      clearInterval(this.processingInterval);
      this.processingInterval = null;
      console.log('🛑 GraphRAG Processor stopped');
    }
  }

  /**
   * Get current processor status
   */
  getStatus(): ProcessorStatus {
    return { ...this.status };
  }

  /**
   * Process emails: generate embeddings and extract entities
   */
  private async processEmails() {
    if (this.status.isRunning) {
      console.log('⏳ GraphRAG processor already running, skipping...');
      return;
    }

    this.status.isRunning = true;
    this.status.lastRun = new Date();
    const startTime = Date.now();

    try {
      console.log('\n📧 Processing emails for GraphRAG...');

      // Get all accounts
      const accounts = await db.query.emailAccounts.findMany({
        columns: { id: true, emailAddress: true },
      });

      if (accounts.length === 0) {
        console.log('No email accounts found');
        return;
      }

      for (const account of accounts) {
        console.log(`\n📬 Processing account: ${account.emailAddress}`);
        
        // Process embeddings
        await this.processEmbeddings(account.id);
        
        // Process entity extraction
        await this.processEntities(account.id);
      }

      const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
      console.log(`\n✅ GraphRAG processing complete in ${elapsed}s`);
      console.log(`   Embeddings: ${this.status.embeddingsGenerated}`);
      console.log(`   Entities: ${this.status.entitiesExtracted}`);
      
    } catch (error) {
      console.error('❌ Error in GraphRAG processor:', error);
    } finally {
      this.status.isRunning = false;
    }
  }

  /**
   * Process embeddings for an account
   */
  private async processEmbeddings(accountId: number) {
    try {
      // Check coverage
      const coverage = await getEmbeddingCoverage(accountId);
      const missing = coverage.totalMessages - coverage.embeddedMessages;

      if (missing === 0) {
        console.log(`  ✅ All emails have embeddings (${coverage.totalMessages} total)`);
        return;
      }

      console.log(`  📊 Missing embeddings: ${missing}/${coverage.totalMessages}`);

      // Fetch emails without embeddings (limit to 100 per run to avoid overwhelming the system)
      const emails = await db
        .select({
          id: emailMessages.id,
          subject: emailMessages.subject,
          bodyPreview: emailMessages.bodyPreview,
          snippet: emailMessages.snippet,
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
        .limit(100)
        .orderBy(sql`${emailMessages.dateSent} DESC`);

      if (emails.length === 0) return;

      console.log(`  ⚙️  Generating embeddings for ${emails.length} emails...`);

      // Prepare email data
      const emailData = emails.map(email => ({
        id: email.id,
        subject: email.subject || 'No Subject',
        bodyText: email.textContent || email.bodyPreview || email.snippet || '',
        snippet: email.snippet || undefined,
      }));

      // Generate embeddings in batches of 50
      const batchSize = 50;
      let generated = 0;

      for (let i = 0; i < emailData.length; i += batchSize) {
        const batch = emailData.slice(i, i + batchSize);
        
        const embeddingResults = await generateEmailEmbeddingsBatch(batch);
        
        const embeddingMap = new Map();
        embeddingResults.forEach((result, emailId) => {
          embeddingMap.set(Number(emailId), {
            embedding: result.embedding,
            model: result.model,
          });
        });

        const storeResult = await storeEmailEmbeddingsBatch(embeddingMap);
        generated += storeResult.success;

        // Small delay to avoid rate limits
        if (i + batchSize < emailData.length) {
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      }

      this.status.embeddingsGenerated += generated;
      console.log(`  ✅ Generated ${generated} embeddings`);
      
    } catch (error) {
      console.error(`  ❌ Error processing embeddings:`, error);
    }
  }

  /**
   * Process entity extraction for an account
   */
  private async processEntities(accountId: number) {
    try {
      // Fetch emails without entity extraction (limit to 50 per run)
      const emails = await db
        .select({
          id: emailMessages.id,
          subject: emailMessages.subject,
          bodyPreview: emailMessages.bodyPreview,
          senderEmail: emailMessages.senderEmail,
          senderName: emailMessages.senderName,
          toRecipients: emailMessages.toRecipients,
          dateSent: emailMessages.dateSent,
          extractedEntities: emailMessages.extractedEntities,
        })
        .from(emailMessages)
        .where(
          and(
            eq(emailMessages.accountId, accountId),
            sql`${emailMessages.extractedEntities} IS NULL`
          )
        )
        .limit(50)
        .orderBy(sql`${emailMessages.dateSent} DESC`);

      if (emails.length === 0) {
        console.log(`  ✅ All emails have entities extracted`);
        return;
      }

      console.log(`  ⚙️  Extracting entities for ${emails.length} emails...`);

      // Extract entities in smaller batches to manage OpenAI rate limits
      const batchSize = 5;
      let extracted = 0;

      for (let i = 0; i < emails.length; i += batchSize) {
        const batch = emails.slice(i, i + batchSize);
        
        for (const email of batch) {
          try {
            // Parse recipients
            const recipients = email.toRecipients
              ? (typeof email.toRecipients === 'string' 
                  ? JSON.parse(email.toRecipients) 
                  : email.toRecipients)
              : [];

            // Extract entities
            const extractionResult = await extractEntitiesFromEmail(
              email.subject || 'No Subject',
              email.bodyPreview || '',
              email.senderEmail || '',
              email.senderName || undefined,
              recipients
            );

            // Store entities in database
            await db
              .update(emailMessages)
              .set({
                extractedEntities: JSON.stringify(extractionResult.entities),
                updatedAt: new Date(),
              })
              .where(eq(emailMessages.id, email.id));

            // Process for graph
            if (extractionResult.entities.length > 0) {
              await processEmailForGraph(
                extractionResult,
                accountId,
                email.id,
                email.subject || 'No Subject',
                email.dateSent || new Date(),
                email.senderEmail || '',
                recipients.map((r: any) => r.email || '')
              );
            }

            extracted++;
            
          } catch (error) {
            console.error(`    ❌ Error processing email ${email.id}:`, error);
          }
        }

        // Delay between batches to respect rate limits
        if (i + batchSize < emails.length) {
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
      }

      this.status.entitiesExtracted += extracted;
      console.log(`  ✅ Extracted entities for ${extracted} emails`);
      
    } catch (error) {
      console.error(`  ❌ Error processing entities:`, error);
    }
  }

  /**
   * Process a single email immediately (for real-time sync)
   */
  async processEmail(emailId: number, accountId: number) {
    try {
      // Fetch email
      const result = await db
        .select({
          id: emailMessages.id,
          subject: emailMessages.subject,
          bodyPreview: emailMessages.bodyPreview,
          snippet: emailMessages.snippet,
          senderEmail: emailMessages.senderEmail,
          senderName: emailMessages.senderName,
          toRecipients: emailMessages.toRecipients,
          dateSent: emailMessages.dateSent,
          textContent: emailContent.textContent,
        })
        .from(emailMessages)
        .leftJoin(emailContent, eq(emailMessages.id, emailContent.messageId))
        .where(eq(emailMessages.id, emailId))
        .limit(1);

      if (result.length === 0) return;

      const email = result[0];

      // Generate embedding
      const embeddingResult = await generateEmailEmbeddingsBatch([{
        id: email.id,
        subject: email.subject || 'No Subject',
        bodyText: email.textContent || email.bodyPreview || email.snippet || '',
        snippet: email.snippet || undefined,
      }]);

      if (embeddingResult.size > 0) {
        const embeddingData = embeddingResult.get(email.id);
        if (embeddingData) {
          await storeEmailEmbeddingsBatch(new Map([
            [email.id, {
              embedding: embeddingData.embedding,
              model: embeddingData.model,
            }]
          ]));
        }
      }

      // Extract entities
      const recipients = email.toRecipients
        ? (typeof email.toRecipients === 'string' 
            ? JSON.parse(email.toRecipients) 
            : email.toRecipients)
        : [];

      const extractionResult = await extractEntitiesFromEmail(
        email.subject || 'No Subject',
        email.bodyPreview || '',
        email.senderEmail || '',
        email.senderName || undefined,
        recipients
      );

      // Store and process for graph
      await db
        .update(emailMessages)
        .set({
          extractedEntities: JSON.stringify(extractionResult.entities),
          updatedAt: new Date(),
        })
        .where(eq(emailMessages.id, email.id));

      if (extractionResult.entities.length > 0) {
        await processEmailForGraph(
          extractionResult,
          accountId,
          email.id,
          email.subject || 'No Subject',
          email.dateSent || new Date(),
          email.senderEmail || '',
          recipients.map((r: any) => r.email || '')
        );
      }

    } catch (error) {
      console.error(`Error processing email ${emailId}:`, error);
    }
  }
}

// Export singleton instance
export const graphRAGProcessor = new GraphRAGProcessor();
