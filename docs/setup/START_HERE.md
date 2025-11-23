# 🚀 START HERE - Make Knowledge Graph Work

## What You Need Running:

1. **Terminal 1:** Worker (processes extraction jobs)
2. **Terminal 2:** Next.js app
3. **Redis:** Background service

## Step-by-Step:

### 1. Start Redis
```bash
brew services start redis
redis-cli ping  # Should say "PONG"
```

### 2. Start Worker
```bash
# Terminal 1
pnpm worker
```

**Look for:**
```
🚀 Worker started
📧 Email sync queue: active
🧠 Entity extraction queue: active
```

### 3. Start App
```bash
# Terminal 2
pnpm dev
```

### 4. Open Browser
Go to: `http://localhost:3000/dashboard`

Sign in with Google.

### 5. Open Console
Press **F12** or **Cmd+Option+I**

### 6. Run This Code
Paste in console and press Enter:

```javascript
fetch('/api/knowledge-graph/auto-extract', { method: 'POST' })
  .then(r => r.json())
  .then(d => console.log('✅', d));
```

### 7. Watch Terminal 1
You should see:
```
Extracting entities for message 123
Extracted 5 entities...
```

### 8. Check Status (in console)
```javascript
fetch('/api/knowledge-graph/status')
  .then(r => r.json())
  .then(d => console.log(d.data));
```

Look for `entityCount > 0` ✅

## If Nothing Happens:

### Check 1: Redis
```bash
redis-cli ping
```
If no PONG → `brew services start redis`

### Check 2: OpenAI Key
```bash
grep OPENAI .env
```
Must have valid `OPENAI_API_KEY=sk-...`

### Check 3: Worker Logs
Look at Terminal 1 for errors.

### Check 4: Have Emails?
In browser console:
```javascript
fetch('/api/sync/status')
  .then(r => r.json())
  .then(d => console.log(d.data.totalMessages));
```

If 0, need to sync emails first!

## That's It!

Once you see worker processing emails, just wait. The graph will fill up automatically.

**Timeline:**
- 10 emails: ~1 minute
- 100 emails: ~5-10 minutes
- 1000 emails: ~1-2 hours

Go to **AI Mode** tab to see the graph visualization! 🎉

---

**Still stuck?** Read `TEST_EXTRACTION.md` for detailed troubleshooting.
