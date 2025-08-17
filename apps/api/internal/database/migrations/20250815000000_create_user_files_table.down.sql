-- Drop user_files table
DROP TRIGGER IF EXISTS update_user_files_updated_at ON user_files;
DROP FUNCTION IF EXISTS update_updated_at_column();
DROP TABLE IF EXISTS user_files;