-- Create proofs table
CREATE TABLE IF NOT EXISTS proofs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    proof BYTEA NOT NULL,
    verifying_key BYTEA NOT NULL,
    public_witness BYTEA NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
);

-- Add index on user_id for faster lookups
CREATE INDEX IF NOT EXISTS idx_proofs_user_id ON proofs(user_id);

-- Add comment to the table
COMMENT ON TABLE proofs IS 'Table storing ZK proofs and their verification data';
