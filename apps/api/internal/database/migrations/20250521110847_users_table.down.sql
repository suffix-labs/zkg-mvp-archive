-- Drop the table
DROP TABLE IF EXISTS users;

-- No need to drop the extension as other tables might use it
-- But if this is the only table using UUID, you can uncomment this:
-- DROP EXTENSION IF EXISTS "uuid-ossp"; 