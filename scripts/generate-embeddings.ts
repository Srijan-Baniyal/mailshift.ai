#!/usr/bin/env node
/**
 * Generate Embeddings Script
 * 
 * Batch process emails to generate vector embeddings for semantic search.
 * This script:
 * - Fetches emails without embeddings
 * - Generates embeddings using OpenAI
 * - Stores embeddings in PostgreSQL with pgvector
 * - Tracks progress and handles errors
 * 
 * Usage:
 *   npx tsx scripts/generate-embeddings.ts [options]
 * 
 * Options:
 *   --account-id <id>    Process specific account (optional)
 *   --batch-size <n>     Emails per batch (default: 50)
 *   --limit <n>          Max emails to process (optional)
 *   --dry-run            Show what would be processed without doing it
 *   --force              Skip confirmation prompts
 */

import { db } from '@/database/client';
import { emailMessages, emailContent } from '@/database/schema';
import { eq, and, sql } from 'drizzle-orm';
import { generateEmailEmbeddingsBatch } from '@/lib/graph-rag/embedding-service';
import { storeEmailEmbeddingsBatch, getEmbeddingCoverage } from '@/lib/graph-rag/vector-search';
import * as readline from 'readline';

interface ScriptOptions {
  accountId?: number;
  batchSize: number;
  limit?: number;
  dryRun: boolean;
  force: boolean;
}

// Parse command line arguments
function parseArgs(): ScriptOptions {
  const args = process.argv.slice(2);
  const options: ScriptOptions = {
    batchSize: 50,
    dryRun: false,
    force: false,
  };

  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case '--account-id':
        options.accountId = parseInt(args[++i]);
        break;
      case '--batch-size':
        options.batchSize = parseInt(args[++i]);
        break;
      case '--limit':
        options.limit = parseInt(args[++i]);
        break;
      case '--dry-run':
        options.dryRun = true;
        break;
      case '--force':
        options.force = true;
        break;
      case '--help':
        console.log(`
Generate Embeddings Script

Usage: npx tsx scripts/generate-embeddings.ts [options]

Options:
  --account-id <id>    Process specific account (optional)
  --batch-size <n>     Emails per batch (default: 50)
  --limit <n>          Max emails to process (optional)
  --dry-run            Show what would be processed without doing it
  --force              Skip confirmation prompts
  --help               Show this help message
        `);
        process.exit(0);
    }
  }

  return options;
}

// Ask for user confirmation
async function confirm(question: string): Promise<boolean> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(`${question} (y/n): `, (answer) => {
      rl.close();
      resolve(answer.toLowerCase() === 'y' || answer.toLowerCase() === 'yes');
    });
  });
}

// Fetch emails without embeddings
async function fetchEmailsWithoutEmbeddings(
  accountId: number | undefined,
  limit: number | undefined
): Promise<Array<{
  id: number;
  accountId: number;
  subject: string | null;
  bodyPreview: string | null;
  snippet: string | null;
  textContent: string | null;
}>> {
  try {
    const query = db
      .select({
        id: emailMessages.id,
        accountId: emailMessages.accountId,
        subject: emailMessages.subject,
        bodyPreview: emailMessages.bodyPreview,
        snippet: emailMessages.snippet,
        textContent: emailContent.textContent,
      })
      .from(emailMessages)
      .leftJoin(emailContent, eq(emailMessages.id, emailContent.messageId))
      .where(
        and(
          sql`${emailMessages.embeddingGeneratedAt} IS NULL`,
          accountId ? eq(emailMessages.accountId, accountId) : sql`true`
        )
      )
      .orderBy(sql`${emailMessages.dateSent} DESC`);

    if (limit) {
      return await query.limit(limit);
    }

    return await query;
  } catch (error) {
    console.error('Error fetching emails:', error);
    throw error;
  }
}

// Main execution
async function main() {
  console.log('📧 Email Embedding Generation Script\n');

  const options = parseArgs();

  // Show current coverage
  if (options.accountId) {
    console.log(`📊 Checking coverage for account ${options.accountId}...\n`);
    const coverage = await getEmbeddingCoverage(options.accountId);
    console.log('Current Status:');
    console.log(`  Total emails: ${coverage.totalMessages}`);
    console.log(`  With embeddings: ${coverage.embeddedMessages}`);
    console.log(`  Coverage: ${coverage.coveragePercentage}%`);
    console.log(`  Missing: ${coverage.totalMessages - coverage.embeddedMessages}\n`);
  }

  // Fetch emails to process
  console.log('🔍 Fetching emails without embeddings...');
  const emails = await fetchEmailsWithoutEmbeddings(options.accountId, options.limit);

  if (emails.length === 0) {
    console.log('✅ All emails already have embeddings!');
    process.exit(0);
  }

  console.log(`\nFound ${emails.length} emails without embeddings\n`);

  // Show sample
  console.log('Sample emails:');
  emails.slice(0, 5).forEach((email, idx) => {
    console.log(`  ${idx + 1}. [${email.id}] ${email.subject || 'No subject'}`);
  });
  if (emails.length > 5) {
    console.log(`  ... and ${emails.length - 5} more\n`);
  }

  // Estimate cost
  const estimatedTokens = emails.length * 400; // Rough estimate
  const estimatedCost = (estimatedTokens / 1000) * 0.00002;
  console.log(`\n💰 Estimated cost: $${estimatedCost.toFixed(4)} USD`);
  console.log(`   (Based on ~400 tokens/email @ $0.00002/1K tokens)\n`);

  if (options.dryRun) {
    console.log('🏃 DRY RUN MODE - No changes will be made');
    process.exit(0);
  }

  // Confirm before proceeding
  if (!options.force && emails.length > 100) {
    const proceed = await confirm(
      `\nThis will process ${emails.length} emails. Continue?`
    );
    if (!proceed) {
      console.log('Cancelled by user.');
      process.exit(0);
    }
  }

  // Process in batches
  console.log(`\n🚀 Starting embedding generation...`);
  console.log(`   Batch size: ${options.batchSize} emails\n`);

  let processed = 0;
  let successful = 0;
  let failed = 0;
  const startTime = Date.now();

  for (let i = 0; i < emails.length; i += options.batchSize) {
    const batch = emails.slice(i, i + options.batchSize);
    const batchNum = Math.floor(i / options.batchSize) + 1;
    const totalBatches = Math.ceil(emails.length / options.batchSize);

    console.log(`\n📦 Processing batch ${batchNum}/${totalBatches} (${batch.length} emails)...`);

    try {
      // Prepare email data
      const emailData = batch.map(email => ({
        id: email.id,
        subject: email.subject || 'No Subject',
        bodyText: email.textContent || email.bodyPreview || email.snippet || '',
        snippet: email.snippet || undefined,
      }));

      // Generate embeddings
      console.log('   ⚙️  Generating embeddings...');
      const embeddingResults = await generateEmailEmbeddingsBatch(emailData);

      // Store in database
      console.log('   💾 Storing embeddings...');
      const embeddingMap = new Map();
      embeddingResults.forEach((result, emailId) => {
        embeddingMap.set(Number(emailId), {
          embedding: result.embedding,
          model: result.model,
        });
      });

      const storeResult = await storeEmailEmbeddingsBatch(embeddingMap);

      successful += storeResult.success;
      failed += storeResult.failed;
      processed += batch.length;

      // Progress update
      const progress = ((processed / emails.length) * 100).toFixed(1);
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(0);
      const rate = (processed / (Date.now() - startTime) * 1000).toFixed(1);
      const eta = Math.ceil((emails.length - processed) / parseFloat(rate));

      console.log(`   ✅ Batch complete: ${storeResult.success} succeeded, ${storeResult.failed} failed`);
      console.log(`   📈 Progress: ${processed}/${emails.length} (${progress}%)`);
      console.log(`   ⏱️  Elapsed: ${elapsed}s | Rate: ${rate} emails/s | ETA: ${eta}s`);

      // Small delay to avoid rate limits
      if (i + options.batchSize < emails.length) {
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    } catch (error) {
      console.error(`\n❌ Error processing batch ${batchNum}:`, error);
      failed += batch.length;
      processed += batch.length;
    }
  }

  // Summary
  const totalTime = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`\n${'='.repeat(60)}`);
  console.log('📊 SUMMARY');
  console.log(`${'='.repeat(60)}`);
  console.log(`Total processed: ${processed} emails`);
  console.log(`Successful: ${successful} ✅`);
  console.log(`Failed: ${failed} ❌`);
  console.log(`Success rate: ${((successful / processed) * 100).toFixed(1)}%`);
  console.log(`Total time: ${totalTime}s`);
  console.log(`Average: ${(processed / parseFloat(totalTime)).toFixed(2)} emails/s`);
  console.log(`${'='.repeat(60)}\n`);

  // Show updated coverage
  if (options.accountId) {
    const finalCoverage = await getEmbeddingCoverage(options.accountId);
    console.log('Updated Coverage:');
    console.log(`  Total emails: ${finalCoverage.totalMessages}`);
    console.log(`  With embeddings: ${finalCoverage.embeddedMessages}`);
    console.log(`  Coverage: ${finalCoverage.coveragePercentage}%\n`);
  }

  console.log('✨ Done!\n');
}

// Run the script
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('\n💥 Fatal error:', error);
    process.exit(1);
  });
