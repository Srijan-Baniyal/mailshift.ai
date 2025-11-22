#!/bin/bash

echo "🔍 Checking MailShift Services..."
echo ""

# Check Redis
echo "1️⃣ Redis:"
if redis-cli ping > /dev/null 2>&1; then
    echo "   ✅ Running"
else
    echo "   ❌ Not running - Run: brew services start redis"
fi

# Check PostgreSQL (Supabase)
echo ""
echo "2️⃣ PostgreSQL (Supabase):"
if grep -q "DATABASE_URL" .env 2>/dev/null; then
    echo "   ✅ DATABASE_URL configured"
else
    echo "   ❌ DATABASE_URL not found in .env"
fi

# Check Neo4j
echo ""
echo "3️⃣ Neo4j:"
if grep -q "NEO4J_URI" .env 2>/dev/null; then
    echo "   ✅ NEO4J_URI configured"
else
    echo "   ❌ NEO4J_URI not found in .env"
fi

# Check OpenAI
echo ""
echo "4️⃣ OpenAI:"
if grep -q "OPENAI_API_KEY" .env 2>/dev/null; then
    echo "   ✅ OPENAI_API_KEY configured"
else
    echo "   ❌ OPENAI_API_KEY not found in .env"
fi

# Check Feature Flags
echo ""
echo "5️⃣ Feature Flags:"
if grep -q "ENABLE_ENTITY_EXTRACTION=true" .env 2>/dev/null; then
    echo "   ✅ Entity extraction enabled"
else
    echo "   ⚠️  Entity extraction not enabled"
fi

if grep -q "ENABLE_EMBEDDINGS=true" .env 2>/dev/null; then
    echo "   ✅ Embeddings enabled"
else
    echo "   ⚠️  Embeddings not enabled"
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "📋 To run the system:"
echo ""
echo "Terminal 1: pnpm worker"
echo "Terminal 2: pnpm dev"
echo ""
echo "Then visit: http://localhost:3000"
echo ""
