#!/usr/bin/env ts-node
/**
 * Background worker for processing Bull MQ jobs
 * Handles email sync, entity extraction, and watch renewal
 * 
 * Run with: npx ts-node scripts/start-worker.ts
 */

// CRITICAL: Load environment variables FIRST before any other imports
import dotenv from 'dotenv';
dotenv.config();

// Main function to ensure proper async initialization
async function startWorker() {
  // Now import the queue - this will import database client with env vars loaded
  await import('@/lib/queue/email-sync-queue');

  console.log('🚀 Worker started - processing jobs from Bull MQ queues');
  console.log('📧 Email sync queue: active');
  console.log('🧠 Entity extraction queue: active');
  console.log('🔄 Watch renewal queue: active');
  console.log('\n✨ Feature flags:');
  console.log(`   ENABLE_ENTITY_EXTRACTION: ${process.env.ENABLE_ENTITY_EXTRACTION}`);
  console.log(`   ENABLE_EMBEDDINGS: ${process.env.ENABLE_EMBEDDINGS}`);
  console.log('\n👀 Watching for jobs... (Press Ctrl+C to stop)\n');
}

// Start the worker
startWorker().catch((error) => {
  console.error('Failed to start worker:', error);
  process.exit(1);
});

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
