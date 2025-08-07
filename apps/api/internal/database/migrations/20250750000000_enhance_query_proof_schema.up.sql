-- Enhanced Query and Proof Schema Migration
-- Add query details, proof results, error handling, and query-proof linking

-- Add new columns to queries table
ALTER TABLE queries ADD COLUMN query_details JSONB;
ALTER TABLE queries ADD COLUMN proof_results JSONB;
ALTER TABLE queries ADD COLUMN error_message TEXT;
ALTER TABLE queries ADD COLUMN completed_at TIMESTAMPTZ;

-- Add query_id column to proofs table to link proofs back to queries
ALTER TABLE proofs ADD COLUMN query_id UUID REFERENCES queries(id) ON DELETE SET NULL;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_queries_status ON queries(status);
CREATE INDEX IF NOT EXISTS idx_queries_user_id_status ON queries(user_id, status);
CREATE INDEX IF NOT EXISTS idx_queries_completed_at ON queries(completed_at) WHERE completed_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_proofs_query_id ON proofs(query_id) WHERE query_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_proofs_user_id_query_id ON proofs(user_id, query_id);

-- Add comments for documentation
COMMENT ON COLUMN queries.query_details IS 'Complete query parameters including dataset, query_mode, trait, position, etc.';
COMMENT ON COLUMN queries.proof_results IS 'Structured proof results with user-friendly interpretations';
COMMENT ON COLUMN queries.error_message IS 'User-friendly error message for failed queries';
COMMENT ON COLUMN queries.completed_at IS 'Timestamp when query was completed successfully';
COMMENT ON COLUMN proofs.query_id IS 'Reference to the query that generated this proof';