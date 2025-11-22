#!/usr/bin/env node

/**
 * Google Cloud Pub/Sub Setup Script for Gmail Watch API
 * 
 * This script helps you set up the required Google Cloud Pub/Sub
 * infrastructure for receiving real-time Gmail notifications.
 * 
 * Prerequisites:
 * 1. Google Cloud Project with billing enabled
 * 2. Gmail API enabled
 * 3. Pub/Sub API enabled
 * 4. gcloud CLI installed and authenticated
 * 
 * Usage:
 *   node scripts/setup-pubsub.js
 */

const { execSync } = require('child_process');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(query) {
  return new Promise(resolve => rl.question(query, resolve));
}

function execute(command, silent = false) {
  try {
    const result = execSync(command, { encoding: 'utf-8' });
    if (!silent) {
      console.log(result);
    }
    return result;
  } catch (error) {
    console.error(`Error executing command: ${command}`);
    console.error(error.message);
    throw error;
  }
}

async function main() {
  console.log('\n📧 Gmail Watch API - Pub/Sub Setup\n');
  console.log('This script will help you set up Google Cloud Pub/Sub for real-time Gmail notifications.\n');
  
  // Check if gcloud is installed
  try {
    execute('gcloud --version', true);
  } catch (error) {
    console.error('❌ gcloud CLI is not installed.');
    console.error('Please install it from: https://cloud.google.com/sdk/docs/install');
    process.exit(1);
  }
  
  // Get current project
  let projectId;
  try {
    projectId = execute('gcloud config get-value project', true).trim();
    console.log(`✅ Current Google Cloud Project: ${projectId}\n`);
  } catch (error) {
    console.error('❌ No active Google Cloud project found.');
    console.error('Please run: gcloud config set project YOUR_PROJECT_ID');
    process.exit(1);
  }
  
  const useCurrentProject = await question(`Use project "${projectId}"? (y/n): `);
  
  if (useCurrentProject.toLowerCase() !== 'y') {
    projectId = await question('Enter your Google Cloud Project ID: ');
    execute(`gcloud config set project ${projectId}`);
  }
  
  // Get configuration
  const topicName = await question('\nEnter Pub/Sub topic name (default: gmail-notifications): ') || 'gmail-notifications';
  const subscriptionName = await question('Enter Pub/Sub subscription name (default: gmail-notifications-sub): ') || 'gmail-notifications-sub';
  const webhookUrl = await question('Enter your webhook URL (e.g., https://your-domain.com/api/gmail-webhook): ');
  
  if (!webhookUrl) {
    console.error('❌ Webhook URL is required!');
    process.exit(1);
  }
  
  console.log('\n📝 Configuration:');
  console.log(`   Project ID: ${projectId}`);
  console.log(`   Topic Name: ${topicName}`);
  console.log(`   Subscription Name: ${subscriptionName}`);
  console.log(`   Webhook URL: ${webhookUrl}\n`);
  
  const confirm = await question('Proceed with setup? (y/n): ');
  
  if (confirm.toLowerCase() !== 'y') {
    console.log('Setup cancelled.');
    process.exit(0);
  }
  
  console.log('\n🚀 Starting setup...\n');
  
  // Step 1: Enable required APIs
  console.log('1️⃣  Enabling required APIs...');
  try {
    execute(`gcloud services enable gmail.googleapis.com --project=${projectId}`);
    execute(`gcloud services enable pubsub.googleapis.com --project=${projectId}`);
    console.log('✅ APIs enabled\n');
  } catch (error) {
    console.error('❌ Failed to enable APIs');
    process.exit(1);
  }
  
  // Step 2: Create Pub/Sub topic
  console.log('2️⃣  Creating Pub/Sub topic...');
  try {
    execute(`gcloud pubsub topics create ${topicName} --project=${projectId}`);
    console.log(`✅ Topic created: projects/${projectId}/topics/${topicName}\n`);
  } catch (error) {
    if (error.message.includes('already exists')) {
      console.log(`ℹ️  Topic already exists: projects/${projectId}/topics/${topicName}\n`);
    } else {
      console.error('❌ Failed to create topic');
      process.exit(1);
    }
  }
  
  // Step 3: Grant Gmail permissions to publish to the topic
  console.log('3️⃣  Granting Gmail permissions...');
  try {
    execute(`gcloud pubsub topics add-iam-policy-binding ${topicName} \
      --member=serviceAccount:gmail-api-push@system.gserviceaccount.com \
      --role=roles/pubsub.publisher \
      --project=${projectId}`);
    console.log('✅ Gmail permissions granted\n');
  } catch (error) {
    console.error('❌ Failed to grant permissions');
    process.exit(1);
  }
  
  // Step 4: Create push subscription
  console.log('4️⃣  Creating push subscription...');
  try {
    execute(`gcloud pubsub subscriptions create ${subscriptionName} \
      --topic=${topicName} \
      --push-endpoint=${webhookUrl} \
      --ack-deadline=30 \
      --project=${projectId}`);
    console.log(`✅ Subscription created: ${subscriptionName}\n`);
  } catch (error) {
    if (error.message.includes('already exists')) {
      console.log(`ℹ️  Subscription already exists: ${subscriptionName}\n`);
      
      const updateSubscription = await question('Update existing subscription? (y/n): ');
      if (updateSubscription.toLowerCase() === 'y') {
        try {
          execute(`gcloud pubsub subscriptions delete ${subscriptionName} --project=${projectId}`);
          execute(`gcloud pubsub subscriptions create ${subscriptionName} \
            --topic=${topicName} \
            --push-endpoint=${webhookUrl} \
            --ack-deadline=30 \
            --project=${projectId}`);
          console.log('✅ Subscription updated\n');
        } catch (updateError) {
          console.error('❌ Failed to update subscription');
        }
      }
    } else {
      console.error('❌ Failed to create subscription');
      process.exit(1);
    }
  }
  
  // Summary
  console.log('\n✅ Setup Complete!\n');
  console.log('📝 Add these to your .env file:\n');
  console.log(`GOOGLE_CLOUD_PROJECT_ID=${projectId}`);
  console.log(`PUBSUB_TOPIC_NAME=${topicName}`);
  console.log(`PUBSUB_SUBSCRIPTION_NAME=${subscriptionName}`);
  console.log(`WEBHOOK_URL=${webhookUrl}`);
  
  console.log('\n🔗 Next Steps:\n');
  console.log('1. Update your .env file with the configuration above');
  console.log('2. Deploy your webhook endpoint to be publicly accessible');
  console.log('3. Call POST /api/gmail-watch/setup to activate Gmail Watch');
  console.log('4. Test by sending yourself an email\n');
  
  console.log('📚 Documentation:');
  console.log('   Gmail Watch API: https://developers.google.com/gmail/api/guides/push');
  console.log('   Pub/Sub: https://cloud.google.com/pubsub/docs\n');
  
  rl.close();
}

main().catch(error => {
  console.error('\n❌ Setup failed:', error.message);
  rl.close();
  process.exit(1);
});
