#!/usr/bin/env node

/**
 * Gmail Watch API Setup Script
 * 
 * This script helps you set up Gmail Watch API with Google Cloud Pub/Sub
 * for real-time email notifications.
 * 
 * Prerequisites:
 * 1. Google Cloud Project with Gmail API enabled
 * 2. Pub/Sub API enabled
 * 3. Service account with appropriate permissions
 * 4. Environment variables configured
 */

import { google } from 'googleapis';
import { PubSub } from '@google-cloud/pubsub';

const PUBSUB_TOPIC_NAME = 'gmail-notifications';
const PUBSUB_SUBSCRIPTION_NAME = 'gmail-notifications-sub';

async function setupGmailWatch() {
  console.log('🚀 Setting up Gmail Watch API...\n');

  try {
    // Initialize Pub/Sub client
    const pubsub = new PubSub({
      projectId: process.env.GOOGLE_CLOUD_PROJECT_ID,
    });

    console.log('📧 Creating Pub/Sub topic...');
    
    // Create topic if it doesn't exist
    const [topic] = await pubsub.topic(PUBSUB_TOPIC_NAME).get({ autoCreate: true });
    console.log(`✅ Topic created: ${topic.name}`);

    // Create subscription if it doesn't exist
    console.log('📬 Creating Pub/Sub subscription...');
    const [subscription] = await topic.subscription(PUBSUB_SUBSCRIPTION_NAME).get({ autoCreate: true });
    console.log(`✅ Subscription created: ${subscription.name}`);

    // Set up webhook endpoint URL
    const webhookUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'https://your-domain.com'}/api/gmail-webhook`;
    
    console.log('🔗 Setting up push subscription...');
    
    // Configure push subscription
    await subscription.setMetadata({
      pushConfig: {
        pushEndpoint: webhookUrl,
        attributes: {
          'x-goog-version': 'v1',
        },
      },
    });

    console.log(`✅ Push subscription configured: ${webhookUrl}`);

    // Initialize Gmail API client
    console.log('📨 Setting up Gmail Watch...');
    
    const auth = new google.auth.GoogleAuth({
      scopes: ['https://www.googleapis.com/auth/gmail.readonly'],
    });
    
    const gmail = google.gmail({ version: 'v1', auth });

    // Set up Gmail Watch
    const watchResponse = await gmail.users.watch({
      userId: 'me',
      requestBody: {
        topicName: `projects/${process.env.GOOGLE_CLOUD_PROJECT_ID}/topics/${PUBSUB_TOPIC_NAME}`,
        labelIds: ['INBOX', 'SENT', 'UNREAD'],
        labelFilterAction: 'include'
      }
    });

    console.log('✅ Gmail Watch configured successfully!');
    console.log(`📊 History ID: ${watchResponse.data.historyId}`);
    console.log(`⏰ Expiration: ${watchResponse.data.expiration}`);

    console.log('\n🎉 Setup complete! Your Gmail Watch API is now configured.');
    console.log('\nNext steps:');
    console.log('1. Make sure your webhook endpoint is accessible from the internet');
    console.log('2. Test the webhook by sending yourself an email');
    console.log('3. Check your application logs for incoming notifications');

  } catch (error) {
    console.error('❌ Setup failed:', error);
    process.exit(1);
  }
}

// Environment validation
function validateEnvironment() {
  const requiredEnvVars = [
    'GOOGLE_CLOUD_PROJECT_ID',
    'GOOGLE_APPLICATION_CREDENTIALS',
  ];

  const missing = requiredEnvVars.filter(envVar => !process.env[envVar]);
  
  if (missing.length > 0) {
    console.error('❌ Missing required environment variables:');
    missing.forEach(envVar => console.error(`   - ${envVar}`));
    console.error('\nPlease set these environment variables and try again.');
    process.exit(1);
  }
}

// Main execution
if (require.main === module) {
  validateEnvironment();
  setupGmailWatch().catch(console.error);
}

export { setupGmailWatch };
