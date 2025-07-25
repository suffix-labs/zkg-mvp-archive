-- Remove index on proof_type
DROP INDEX IF EXISTS idx_proofs_proof_type;

-- Remove proof_type column from proofs table
ALTER TABLE proofs DROP COLUMN IF EXISTS proof_type;