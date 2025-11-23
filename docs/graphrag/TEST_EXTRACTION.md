# Test Entity Extraction - Simple Steps

## The Problem
The `pnpm test-extraction` script has SSL connection issues with Supabase.

## The Solution
Test directly from the browser console instead!

### Step 1: Start Services

**Terminal 1: Worker**
```bash
pnpm worker
```
You should see:
```
🚀 Worker started - processing jobs from Bull MQ queues
📧 Email sync queue: active
🧠 Entity extraction queue: active
```

**Terminal 2: App**
```bash
pnpm dev
```

### Step 2: Test from Browser

1. Open browser: `http://localhost:3000/dashboard`
2. Sign in
3. Open browser console (F12 or Cmd+Option+I)
4. Paste this code:

```javascript
// Trigger entity extraction
fetch('/api/knowledge-graph/auto-extract', {
  method: 'POST'
})
  .then(r => r.json())
  .then(data => {
    console.log('✅ Result:', data);
    if (data.queued > 0) {
      console.log(`🎉 Queued ${data.queued} emails!`);
      console.log('👀 Watch the worker terminal now!');
    } else {
      console.log('ℹ️ No unprocessed emails found');
    }
  })
  .catch(err => console.error('❌ Error:', err));
```

5. Press Enter

### Step 3: Watch Worker Terminal

You should see (in Terminal 1):
```
Extracting entities for message 123
Extracted 5 entities for message 123
Generated embedding for message 123
```

### Step 4: Check Results

In browser console, paste:
```javascript
// Check status
fetch('/api/knowledge-graph/status')
  .then(r => r.json())
  .then(data => console.log('Graph Status:', data.data));
```

You should see:
```json
{
  "neo4j": {
    "connected": true,
    "entityCount": 5,  // This should be > 0!
    "relationshipCount": 2
  },
  "embeddings": {
    "totalEmails": 100,
    "withEmbeddings": 1,
    "coverage": 1
  },
  "status": "processing"
}
```

## If It Works! 🎉

The worker will keep processing all queued emails. You can:

1. **Watch live progress:**
   - Keep browser console open
   - Run the status check every few seconds
   - See `entityCount` grow!

2. **Check queue stats:**
   ```javascript
   fetch('/api/queue/stats')
     .then(r => r.json())
     .then(data => console.log('Queue:', data));
   ```

3. **View the graph:**
   - Go to AI Mode tab in dashboard
   - See nodes and edges appear!

## If It Doesn't Work 😢

### Check 1: Worker Running?
Look at Terminal 1 - should show the startup message.

### Check 2: Redis Connected?
```bash
redis-cli ping
# Should return: PONG
```

If not:
```bash
brew services start redis
```

### Check 3: OpenAI API Key?
```bash
grep OPENAI_API_KEY .env
```

Should show a valid key starting with `sk-`

### Check 4: Any Emails to Process?
In browser console:
```javascript
fetch('/api/sync/status')
  .then(r => r.json())
  .then(data => console.log('Sync Status:', data.data));
```

Should show `totalMessages > 0`. If not, trigger a sync first:
```javascript
fetch('/api/sync', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ syncType: 'full', maxThreads: 100 })
})
  .then(r => r.json())
  .then(data => console.log('Sync Result:', data));
```

## Common Worker Errors

### "401 Unauthorized" from OpenAI
❌ Invalid API key
✅ Check `.env` has correct `OPENAI_API_KEY`

### "Failed to connect to Neo4j"
❌ Neo4j credentials wrong
✅ Check `.env` has correct `NEO4J_URI`, `NEO4J_USERNAME`, `NEO4J_PASSWORD`

### "Connection refused" (Redis)
❌ Redis not running
✅ Run `brew services start redis`

### No logs at all
❌ Worker not picking up jobs
✅ Restart worker: Ctrl+C then `pnpm worker`

## Expected Timeline

Once working:
- **10 emails**: ~30-60 seconds
- **100 emails**: ~5-10 minutes
- **1000 emails**: ~1-2 hours

Each email takes ~3-5 seconds to fully process (extraction + graph + embedding).

## Success Looks Like:

**Worker Terminal:**
```
Extracting entities for message 1
Extracted 7 entities for message 1
Generated embedding for message 1
Extracting entities for message 2
Extracted 5 entities for message 2
Generated embedding for message 2
...
```

**Browser Console (status check):**
```json
{
  "entityCount": 47,  // Growing!
  "relationshipCount": 23,  // Growing!
  "coverage": 15  // Percentage with embeddings
}
```

**Graph Visualization:**
Nodes and edges appearing in the AI Mode tab!

**Chat Works:**
Ask: "Who have I been emailing about?" → Get real answers! 🎉
