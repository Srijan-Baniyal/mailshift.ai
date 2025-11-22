// Load environment variables first
import dotenv from 'dotenv';
dotenv.config({ path: '.env' });

import { db } from '../database/client';
import { emailMessages, emailAccounts } from '../database/schema';
import { eq } from 'drizzle-orm';
import { addEntityExtractionJob } from '../lib/queue/email-sync-queue';

async function testEntityExtraction() {
  console.log('🔍 Testing entity extraction...\n');

  // Get an email account
  const accounts = await db.select().from(emailAccounts).limit(1);
  
  if (accounts.length === 0) {
    console.log('❌ No email accounts found. Sign in first!');
    process.exit(1);
  }

  const account = accounts[0];
  console.log(`✅ Found account: ${account.emailAddress}`);

  // Get a message that hasn't been processed
  const unprocessedMessages = await db
    .select()
    .from(emailMessages)
    .where(eq(emailMessages.accountId, account.id))
    .limit(5);

  if (unprocessedMessages.length === 0) {
    console.log('❌ No messages found. Sync emails first!');
    process.exit(1);
  }

  console.log(`✅ Found ${unprocessedMessages.length} messages\n`);

  // Queue first message for extraction
  const message = unprocessedMessages[0];
  console.log(`📧 Queuing message ${message.id} for extraction...`);
  console.log(`   Subject: ${message.subject}`);
  console.log(`   From: ${message.senderEmail}\n`);

  try {
    await addEntityExtractionJob({
      messageId: message.id,
      accountId: account.id,
      userId: account.clerkUserId,
    });

    console.log('✅ Job queued successfully!');
    console.log('\n💡 Now watch the worker terminal for processing...');
    console.log('   You should see: "Extracting entities for message X"');
    
  } catch (error) {
    console.error('❌ Failed to queue job:', error);
    process.exit(1);
  }

  process.exit(0);
}

testEntityExtraction().catch(console.error);
