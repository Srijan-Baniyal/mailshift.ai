-- =====================================================
-- Phase 4: Graph RAG - Vector Embeddings Setup
-- =====================================================
-- This migration adds pgvector extension and embedding columns
-- for semantic search capabilities in the Graph RAG system.

-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Add embedding column to email_messages table
-- Using 1536 dimensions for OpenAI text-embedding-3-small
ALTER TABLE email_messages 
ADD COLUMN IF NOT EXISTS embedding vector(1536);

-- Add embedding metadata columns
ALTER TABLE email_messages 
ADD COLUMN IF NOT EXISTS embedding_model varchar(100) DEFAULT 'text-embedding-3-small',
ADD COLUMN IF NOT EXISTS embedding_generated_at timestamp;

-- Create index for fast similarity search (HNSW index)
-- HNSW (Hierarchical Navigable Small World) provides excellent performance
CREATE INDEX IF NOT EXISTS email_messages_embedding_idx 
ON email_messages 
USING hnsw (embedding vector_cosine_ops)
WITH (m = 16, ef_construction = 64);

-- Alternative: IVFFlat index (faster build, but slower search)
-- Uncomment if you prefer faster indexing over search speed
-- CREATE INDEX IF NOT EXISTS email_messages_embedding_ivf_idx 
-- ON email_messages 
-- USING ivfflat (embedding vector_cosine_ops)
-- WITH (lists = 100);

-- Add index on embedding_generated_at for tracking coverage
CREATE INDEX IF NOT EXISTS email_messages_embedding_generated_at_idx 
ON email_messages (embedding_generated_at);

-- Create a view for tracking embedding coverage
CREATE OR REPLACE VIEW embedding_coverage AS
SELECT 
  account_id,
  COUNT(*) as total_messages,
  COUNT(embedding) as embedded_messages,
  ROUND(COUNT(embedding)::numeric / NULLIF(COUNT(*), 0) * 100, 2) as coverage_percentage,
  MIN(embedding_generated_at) as first_embedded_at,
  MAX(embedding_generated_at) as last_embedded_at
FROM email_messages
GROUP BY account_id;

-- Add comments for documentation
COMMENT ON COLUMN email_messages.embedding IS 'Vector embedding (1536 dimensions) for semantic search using OpenAI text-embedding-3-small';
COMMENT ON COLUMN email_messages.embedding_model IS 'Model used to generate the embedding';
COMMENT ON COLUMN email_messages.embedding_generated_at IS 'Timestamp when the embedding was generated';

-- Function to calculate cosine similarity (helper for queries)
CREATE OR REPLACE FUNCTION cosine_similarity(a vector, b vector)
RETURNS float
AS $$
  SELECT 1 - (a <=> b);
$$ LANGUAGE SQL IMMUTABLE STRICT PARALLEL SAFE;

-- Function to find similar emails
CREATE OR REPLACE FUNCTION find_similar_emails(
  query_embedding vector(1536),
  account_id_filter integer,
  similarity_threshold float DEFAULT 0.7,
  max_results integer DEFAULT 10
)
RETURNS TABLE (
  message_id integer,
  similarity float,
  subject text,
  snippet text,
  sender_email text,
  date_sent timestamp
)
AS $$
  SELECT 
    id as message_id,
    cosine_similarity(embedding, query_embedding) as similarity,
    subject,
    snippet,
    sender_email,
    date_sent
  FROM email_messages
  WHERE 
    account_id = account_id_filter
    AND embedding IS NOT NULL
    AND cosine_similarity(embedding, query_embedding) >= similarity_threshold
  ORDER BY similarity DESC
  LIMIT max_results;
$$ LANGUAGE SQL STABLE PARALLEL SAFE;

-- Refresh the view
COMMENT ON VIEW embedding_coverage IS 'Tracks embedding generation coverage per account';

-- Grant necessary permissions (adjust if using different roles)
-- GRANT EXECUTE ON FUNCTION cosine_similarity TO your_app_user;
-- GRANT EXECUTE ON FUNCTION find_similar_emails TO your_app_user;

-- Success message
DO $$ 
BEGIN 
  RAISE NOTICE '✅ pgvector migration completed successfully';
  RAISE NOTICE '📊 Embedding column added to email_messages';
  RAISE NOTICE '🔍 HNSW index created for fast similarity search';
  RAISE NOTICE '📈 Helper functions and views created';
END $$;
