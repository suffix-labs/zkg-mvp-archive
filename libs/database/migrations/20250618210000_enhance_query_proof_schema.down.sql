-- Rollback Enhanced Query and Proof Schema Migration
-- Remove query details, proof results, error handling, and query-proof linking

-- Drop indexes
DROP INDEX IF EXISTS idx_proofs_user_id_query_id;
DROP INDEX IF EXISTS idx_proofs_query_id;
DROP INDEX IF EXISTS idx_queries_completed_at;
DROP INDEX IF EXISTS idx_queries_user_id_status;
DROP INDEX IF EXISTS idx_queries_status;

-- Remove query_id column from proofs table
ALTER TABLE proofs DROP COLUMN IF EXISTS query_id;

-- Remove new columns from queries table
ALTER TABLE queries DROP COLUMN IF EXISTS completed_at;
ALTER TABLE queries DROP COLUMN IF EXISTS error_message;
ALTER TABLE queries DROP COLUMN IF EXISTS proof_results;
ALTER TABLE queries DROP COLUMN IF EXISTS query_details;