-- Add proof_type column to proofs table
ALTER TABLE proofs ADD COLUMN proof_type VARCHAR(50) NOT NULL DEFAULT 'eye_color';

-- Remove the default after adding the column (for future inserts to require explicit proof_type)
ALTER TABLE proofs ALTER COLUMN proof_type DROP DEFAULT;

-- Add index on proof_type for faster filtering
CREATE INDEX IF NOT EXISTS idx_proofs_proof_type ON proofs(proof_type);

-- Add comment to the new column
COMMENT ON COLUMN proofs.proof_type IS 'Type of genomic proof (chromosome, eye_color, brca1, herc2)';