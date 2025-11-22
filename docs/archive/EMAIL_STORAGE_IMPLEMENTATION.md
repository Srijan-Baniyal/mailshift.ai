# 📧 Email Storage & Gmail Watch API Implementation

This implementation provides a comprehensive email storage system with Gmail Watch API integration for real-time email synchronization.

## 🏗️ Architecture Overview

### Core Components

1. **Database Schema** - Comprehensive email storage with proper relations
2. **Email Sync Engine** - Handles full and incremental synchronization
3. **Gmail Watch API** - Real-time notifications via Google Pub/Sub
4. **Webhook Handler** - Processes incoming Gmail notifications
5. **API Routes** - Serve stored email data with Gmail API fallback
6. **Sync Manager** - Dashboard component for sync management

### Data Flow

```
Gmail → Watch API → Pub/Sub → Webhook → Sync Engine → Database → Dashboard
```

## 📊 Database Schema

### Tables Created

- `email_accounts` - User email account information and sync state
- `email_threads` - Thread-level email metadata
- `email_messages` - Individual message details
- `email_content` - Full email content (separated for performance)
- `sync_jobs` - Background sync job tracking
- `gmail_stats` - Existing stats table (preserved)

### Key Features

- **Multi-tenant isolation** using Clerk user IDs
- **Optimized indexes** for fast queries at scale
- **JSONB fields** for flexible metadata storage
- **Cascade deletes** for data consistency
- **Timestamp tracking** for sync management

## 🚀 Getting Started

### 1. Database Migration

The database schema has been updated. Run the migration:

```bash
npx drizzle-kit push
```

### 2. Environment Variables

Add these to your `.env.local`:

```env
# Google Cloud (for Gmail Watch API)
GOOGLE_CLOUD_PROJECT_ID=your-project-id
GOOGLE_APPLICATION_CREDENTIALS=path/to/service-account.json

# Pub/Sub Topic (optional, defaults to 'gmail-notifications')
PUBSUB_TOPIC_NAME=gmail-notifications
```

### 3. Gmail Watch API Setup

Run the setup script to configure Gmail Watch API:

```bash
node scripts/setup-gmail-watch.js
```

Or manually configure:

1. Enable Gmail API and Pub/Sub API in Google Cloud Console
2. Create a Pub/Sub topic: `gmail-notifications`
3. Create a push subscription pointing to your webhook endpoint
4. Set up Gmail Watch using the topic name

## 📡 API Endpoints

### Sync Management

- `POST /api/sync/emails` - Trigger email sync
  ```json
  {
    "syncType": "incremental" | "full",
    "maxThreads": 1000
  }
  ```

- `GET /api/sync/status` - Get sync status

### Gmail Watch API

- `POST /api/gmail-watch/setup` - Setup Gmail Watch
- `GET /api/gmail-watch/status` - Get watch status
- `DELETE /api/gmail-watch` - Stop Gmail Watch

### Webhook

- `POST /api/gmail-webhook` - Handle Gmail notifications
- `GET /api/gmail-webhook` - Health check

### Updated Email Routes

All existing email routes now support stored data with Gmail API fallback:

- `GET /api/mails/list?useStored=true` - Get emails from database
- `GET /api/mails/thread/[threadId]?useStored=true` - Get thread from database

## 🔄 Sync Engine Features

### Full Sync
- Syncs all email folders (Inbox, Sent, Draft, Trash, Spam)
- Processes up to 1000 threads by default
- Creates comprehensive thread and message records
- Stores full email content separately

### Incremental Sync
- Uses Gmail History API for efficient updates
- Only processes changed emails since last sync
- Handles new messages, deletions, and label changes
- Maintains sync state and history tracking

### Background Processing
- Sync jobs tracked in database
- Progress monitoring and error handling
- Retry logic with exponential backoff
- User isolation and data consistency

## 🎛️ Dashboard Integration

### SyncManager Component

The `SyncManager` component provides:

- **Real-time sync status** display
- **Manual sync triggers** (incremental/full)
- **Progress tracking** with visual indicators
- **Storage statistics** (threads, messages, storage used)
- **Last sync timestamps** and history tracking

### Usage

```tsx
import SyncManager from '@/components/DashboardComponents/SyncManager';

export default function Dashboard() {
  return (
    <div>
      <SyncManager />
      {/* Other dashboard components */}
    </div>
  );
}
```

## 🔧 Configuration Options

### Sync Settings

```typescript
// Full sync configuration
const syncResult = await syncEngine.performFullSync({
  maxThreads: 1000,        // Maximum threads to sync
  folders: ['INBOX', 'SENT'], // Specific folders to sync
  includeContent: true     // Store full email content
});

// Incremental sync configuration
const syncResult = await syncEngine.performIncrementalSync({
  historyId: '12345',      // Specific history ID to start from
  maxChanges: 100         // Maximum changes to process
});
```

### Gmail Watch Configuration

```typescript
// Watch setup
const watchResponse = await gmailWatchAPI.setupWatch({
  topicName: 'projects/your-project/topics/gmail-notifications',
  labelIds: ['INBOX', 'SENT', 'UNREAD'],
  labelFilterAction: 'include'
});
```

## 📈 Performance Considerations

### Database Optimization

- **Indexes** on frequently queried fields
- **JSONB** for flexible metadata storage
- **Separate content table** for large email bodies
- **Cascade deletes** for data consistency

### API Performance

- **Stored data first** with Gmail API fallback
- **Batch processing** for large sync operations
- **Rate limiting** and retry logic
- **Background processing** for heavy operations

### Scalability

- **User isolation** using Clerk user IDs
- **Horizontal scaling** ready architecture
- **Efficient queries** with proper indexing
- **Background job processing** for sync operations

## 🛠️ Development

### Testing Sync Engine

```typescript
import { EmailSyncEngine } from '@/lib/EmailUtilities/email-sync-engine';

// Test full sync
const syncEngine = await EmailSyncEngine.createForCurrentUser();
const result = await syncEngine.performFullSync(100);
console.log('Sync result:', result);

// Test incremental sync
const result = await syncEngine.performIncrementalSync();
console.log('Incremental sync result:', result);
```

### Testing Gmail Watch

```typescript
import { gmailWatchAPI } from '@/lib/EmailUtilities/gmail-watch-api';

// Setup watch
const watchResponse = await gmailWatchAPI.setupWatch({
  topicName: 'projects/your-project/topics/gmail-notifications'
});

// Check status
const status = await gmailWatchAPI.getWatchStatus();
console.log('Watch status:', status);
```

## 🔍 Monitoring & Debugging

### Sync Job Tracking

All sync operations are tracked in the `sync_jobs` table:

```sql
SELECT 
  job_type,
  status,
  processed_items,
  failed_items,
  started_at,
  completed_at,
  error_message
FROM sync_jobs 
WHERE account_id = ? 
ORDER BY created_at DESC;
```

### Webhook Debugging

Check webhook logs for Gmail notifications:

```bash
# Monitor webhook endpoint
curl -X POST https://your-domain.com/api/gmail-webhook \
  -H "Content-Type: application/json" \
  -d '{"test": "notification"}'
```

### Performance Monitoring

Monitor database performance:

```sql
-- Check sync status across users
SELECT 
  clerk_user_id,
  sync_status,
  total_threads,
  total_messages,
  last_incremental_sync_at
FROM email_accounts 
ORDER BY last_incremental_sync_at DESC;
```

## 🚨 Troubleshooting

### Common Issues

1. **Sync Fails**
   - Check Gmail API quotas
   - Verify OAuth tokens are valid
   - Check database connection

2. **Webhook Not Receiving Notifications**
   - Verify Pub/Sub topic exists
   - Check webhook URL is accessible
   - Verify Gmail Watch is active

3. **Performance Issues**
   - Check database indexes
   - Monitor sync job progress
   - Consider reducing sync batch sizes

### Debug Commands

```bash
# Check sync status
curl https://your-domain.com/api/sync/status

# Trigger manual sync
curl -X POST https://your-domain.com/api/sync/emails \
  -H "Content-Type: application/json" \
  -d '{"syncType": "incremental"}'

# Check Gmail Watch status
curl https://your-domain.com/api/gmail-watch/status
```

## 🔐 Security Considerations

- **User isolation** using Clerk user IDs
- **Encrypted OAuth tokens** in database
- **Webhook signature verification** (recommended)
- **Rate limiting** on API endpoints
- **Input validation** on all endpoints

## 📚 Next Steps

1. **Set up Gmail Watch API** using the provided script
2. **Run initial full sync** to populate the database
3. **Test webhook notifications** by sending test emails
4. **Monitor sync performance** and adjust batch sizes
5. **Implement additional features** like email search and filtering

## 🤝 Contributing

When contributing to this implementation:

1. **Test sync operations** thoroughly
2. **Verify database migrations** work correctly
3. **Check webhook handling** with real Gmail notifications
4. **Monitor performance** with large email volumes
5. **Update documentation** for any API changes

---

This implementation provides a solid foundation for email storage and real-time synchronization. The system is designed to scale and can handle thousands of users with proper infrastructure setup.
