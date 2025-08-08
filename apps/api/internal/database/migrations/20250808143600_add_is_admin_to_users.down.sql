-- Remove the is_admin column from users table
-- First drop the index
DROP INDEX IF EXISTS idx_users_is_admin;

-- Then drop the column
ALTER TABLE users 
DROP COLUMN IF EXISTS is_admin;