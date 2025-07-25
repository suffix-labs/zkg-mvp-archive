-- Drop the trigger first
DROP TRIGGER IF EXISTS update_beta_signups_updated_at ON beta_signups;

-- Drop the function
DROP FUNCTION IF EXISTS update_updated_at_column();

-- Drop the table
DROP TABLE IF EXISTS beta_signups;