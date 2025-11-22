#!/usr/bin/env ts-node
/**
 * Background worker for processing Bull MQ jobs
 * Handles email sync, entity extraction, and watch renewal
 * 
 * Run with: npx ts-node scripts/start-worker.ts
 */

import '@/lib/queue/email-sync-queue';

console.log('🚀 Worker started - processing jobs from Bull MQ queues');
console.log('📧 Email sync queue: active');
console.log('🧠 Entity extraction queue: active');
console.log('🔄 Watch renewal queue: active');
console.log('\n✨ Feature flags:');
console.log(`   ENABLE_ENTITY_EXTRACTION: ${process.env.ENABLE_ENTITY_EXTRACTION}`);
console.log(`   ENABLE_EMBEDDINGS: ${process.env.ENABLE_EMBEDDINGS}`);
console.log('\n👀 Watching for jobs... (Press Ctrl+C to stop)\n');

// Keep the process alive
process.on('SIGINT', async () => {
  console.log('\n\n👋 Shutting down gracefully...');
  const { closeQueues } = await import('@/lib/queue/email-sync-queue');
  await closeQueues();
  console.log('✅ All queues closed');
  process.exit(0);
});

// Handle uncaught errors
process.on('unhandledRejection', (error) => {
  console.error('❌ Unhandled rejection:', error);
});

process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught exception:', error);
});
