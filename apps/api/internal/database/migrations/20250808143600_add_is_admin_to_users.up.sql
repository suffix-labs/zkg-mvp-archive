-- Add is_admin column to users table (if it doesn't exist)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'users' AND column_name = 'is_admin') THEN
        ALTER TABLE users ADD COLUMN is_admin BOOLEAN NOT NULL DEFAULT FALSE;
    END IF;
END $$;

-- Add comment to the new column
COMMENT ON COLUMN users.is_admin IS 'Flag indicating if user has admin privileges';

-- Create index on is_admin for faster admin queries (if it doesn't exist)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_users_is_admin') THEN
        CREATE INDEX idx_users_is_admin ON users(is_admin) WHERE is_admin = TRUE;
    END IF;
END $$;

-- Update existing admin users to have admin privileges
-- Note: These emails should match your current admin configuration
UPDATE users SET is_admin = TRUE
WHERE email IN (
    'thomas@zkgenomics.xyz',
    'catherine@zkgenomics.xyz'
);
