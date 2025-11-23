#!/usr/bin/env node
/**
 * Test Hybrid Retrieval Script
 * 
 * Tests the complete hybrid retrieval pipeline (vector + graph + keyword).
 */

import { performHybridRetrieval, explainResult } from '@/lib/graph-rag/hybrid-retrieval';
import { getEmbeddingCoverage } from '@/lib/graph-rag/vector-search';

// Test queries
const TEST_QUERIES = [
  "Who have I been communicating with about the budget?",
  "Show me emails about project deadlines",
  "What did John say last month?",
  "Emails from Acme Corporation",
  "Meeting schedule for next week",
];

async function main() {
  console.log('🧪 Testing Hybrid Retrieval System\n');

  // Check if embeddings exist
  console.log('Checking embedding coverage...');
  try {
    const coverage = await getEmbeddingCoverage(1); // Using account 1
    console.log(`  Total emails: ${coverage.totalMessages}`);
    console.log(`  With embeddings: ${coverage.embeddedMessages}`);
    console.log(`  Coverage: ${coverage.coveragePercentage}%\n`);

    if (coverage.embeddedMessages === 0) {
      console.log('⚠️  No embeddings found! Please run:');
      console.log('   pnpm generate-embeddings --account-id 1\n');
      process.exit(1);
    }
  } catch (error) {
    console.log('⚠️  Could not check coverage (account may not exist)\n');
  }

  // Test each query
  for (let i = 0; i < TEST_QUERIES.length; i++) {
    const query = TEST_QUERIES[i];
    console.log(`\n${'='.repeat(70)}`);
    console.log(`Test ${i + 1}/${TEST_QUERIES.length}: "${query}"`);
    console.log('='.repeat(70));

    try {
      const results = await performHybridRetrieval(query, {
        accountId: 1,
        limit: 5,
        vectorWeight: 0.3,
        graphWeight: 0.3,
        keywordWeight: 0.2,
        recencyWeight: 0.2,
        includeExplanations: true,
      });

      if (results.length === 0) {
        console.log('❌ No results found\n');
        continue;
      }

      console.log(`✅ Found ${results.length} results:\n`);

      results.forEach((result, idx) => {
        console.log(`${idx + 1}. [${result.messageId}] ${result.subject || 'No subject'}`);
        console.log(`   Score: ${result.score.toFixed(3)} (V:${result.vectorScore.toFixed(2)} G:${result.graphScore.toFixed(2)} K:${result.keywordScore.toFixed(2)} R:${result.recencyScore.toFixed(2)})`);
        
        if (result.matchedEntities.length > 0) {
          console.log(`   Entities: ${result.matchedEntities.join(', ')}`);
        }

        if (result.keywordMatches.length > 0) {
          console.log(`   Keywords: ${result.keywordMatches.map(m => `"${m.term}"`).join(', ')}`);
        }

        if (result.explanation) {
          console.log(`\n   Explanation:`);
          console.log(result.explanation.split('\n').map(line => `   ${line}`).join('\n'));
        }

        console.log('');
      });

    } catch (error) {
      console.error(`❌ Error:`, error instanceof Error ? error.message : error);
    }
  }

  console.log('\n' + '='.repeat(70));
  console.log('✨ Testing Complete!');
  console.log('='.repeat(70) + '\n');
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('\n💥 Fatal error:', error);
    process.exit(1);
  });
