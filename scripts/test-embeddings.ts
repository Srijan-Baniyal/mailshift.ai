#!/usr/bin/env node
/**
 * Test Embeddings Script
 * 
 * Tests the embedding generation and vector search functionality.
 */

import { generateEmbedding, generateEmailEmbedding, cosineSimilarity } from '@/lib/graph-rag/embedding-service';
import { searchSimilarEmails, getEmbeddingCoverage } from '@/lib/graph-rag/vector-search';

async function main() {
  console.log('🧪 Testing Embedding Service\n');

  // Test 1: Generate embedding for simple text
  console.log('Test 1: Generate embedding for simple text');
  try {
    const result = await generateEmbedding('Hello, this is a test email about project deadlines.');
    console.log(`✅ Generated embedding with ${result.dimensions} dimensions`);
    console.log(`   Model: ${result.model}`);
    console.log(`   Tokens used: ${result.tokensUsed}`);
  } catch (error) {
    console.error('❌ Failed:', error);
  }

  // Test 2: Generate embedding for email
  console.log('\nTest 2: Generate embedding for email');
  try {
    const result = await generateEmailEmbedding(
      'Project Update - Q4 Deliverables',
      'Hi team, I wanted to update everyone on our Q4 project deliverables. The deadline is approaching fast.',
      'Project Update - Q4 Deliverables Hi team, I wanted to update...'
    );
    console.log(`✅ Generated email embedding with ${result.dimensions} dimensions`);
    console.log(`   Tokens used: ${result.tokensUsed}`);
  } catch (error) {
    console.error('❌ Failed:', error);
  }

  // Test 3: Test cosine similarity
  console.log('\nTest 3: Test cosine similarity');
  try {
    const embedding1 = await generateEmbedding('Machine learning and artificial intelligence');
    const embedding2 = await generateEmbedding('AI and ML technologies');
    const embedding3 = await generateEmbedding('Cooking recipes and food');

    const similarity12 = cosineSimilarity(embedding1.embedding, embedding2.embedding);
    const similarity13 = cosineSimilarity(embedding1.embedding, embedding3.embedding);

    console.log(`✅ Similarity between similar texts: ${similarity12.toFixed(3)}`);
    console.log(`   Similarity between different texts: ${similarity13.toFixed(3)}`);
    console.log(`   Difference: ${(similarity12 - similarity13).toFixed(3)}`);
    
    if (similarity12 > similarity13) {
      console.log('   ✅ Similar texts have higher similarity (as expected)');
    } else {
      console.log('   ⚠️  Warning: Similar texts should have higher similarity');
    }
  } catch (error) {
    console.error('❌ Failed:', error);
  }

  // Test 4: Test vector search (requires database with embeddings)
  console.log('\nTest 4: Test vector search');
  try {
    const queryEmbedding = await generateEmbedding('budget planning for next quarter');
    
    console.log('   Searching for similar emails (this will fail if no embeddings exist)...');
    const results = await searchSimilarEmails(queryEmbedding.embedding, {
      accountId: 1, // Using account 1 as example
      limit: 5,
      minSimilarity: 0.5,
    });

    if (results.length > 0) {
      console.log(`✅ Found ${results.length} similar emails:`);
      results.forEach((result, idx) => {
        console.log(`   ${idx + 1}. [${result.messageId}] ${result.subject || 'No subject'}`);
        console.log(`      Similarity: ${result.similarity.toFixed(3)}`);
      });
    } else {
      console.log('   ℹ️  No similar emails found (database may not have embeddings yet)');
    }
  } catch (error) {
    console.log('   ℹ️  Vector search test skipped (database may not have embeddings yet)');
    console.log(`   Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }

  // Test 5: Check embedding coverage
  console.log('\nTest 5: Check embedding coverage');
  try {
    const coverage = await getEmbeddingCoverage(1); // Using account 1 as example
    console.log(`✅ Embedding coverage for account 1:`);
    console.log(`   Total messages: ${coverage.totalMessages}`);
    console.log(`   Embedded messages: ${coverage.embeddedMessages}`);
    console.log(`   Coverage: ${coverage.coveragePercentage}%`);
    
    if (coverage.oldestEmbedding) {
      console.log(`   Oldest: ${coverage.oldestEmbedding.toISOString()}`);
    }
    if (coverage.newestEmbedding) {
      console.log(`   Newest: ${coverage.newestEmbedding.toISOString()}`);
    }
  } catch (error) {
    console.log('   ℹ️  Coverage check skipped (account may not exist)');
  }

  console.log('\n✨ Tests complete!\n');
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('\n💥 Fatal error:', error);
    process.exit(1);
  });
