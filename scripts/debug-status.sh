#!/bin/bash

echo "🔍 MailShift System Status"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Check if app is running
if ! curl -s http://localhost:3000/api/sync/status > /dev/null 2>&1; then
    echo "❌ App not running! Start with: pnpm dev"
    echo ""
    exit 1
fi

echo "✅ App is running"
echo ""

# Check knowledge graph status
echo "📊 Knowledge Graph Status:"
curl -s http://localhost:3000/api/knowledge-graph/status | jq '.'
echo ""

# Check sync status
echo "📧 Email Sync Status:"
curl -s http://localhost:3000/api/sync/status | jq '.'
echo ""

# Check queue stats
echo "⚙️  Queue Stats:"
curl -s http://localhost:3000/api/queue/stats | jq '.'
echo ""

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "💡 Tips:"
echo ""
echo "If entityCount = 0:"
echo "  1. Make sure worker is running: pnpm worker"
echo "  2. Check ENABLE_ENTITY_EXTRACTION=true in .env"
echo "  3. Trigger sync: curl -X POST http://localhost:3000/api/sync"
echo ""
echo "If totalEmails = 0:"
echo "  1. Sign in to the app"
echo "  2. Click 'Sync Emails' in dashboard"
echo "  3. Wait for sync to complete"
echo ""
