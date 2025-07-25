-- Remove unique constraint on public_witness column
ALTER TABLE proofs DROP CONSTRAINT IF EXISTS uq_public_witness;