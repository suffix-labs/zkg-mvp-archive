CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE queries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider VARCHAR(50) NOT NULL,
    type VARCHAR(50) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'requested',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create index on user_id for faster queries
CREATE INDEX idx_queries_user_id ON queries(user_id);

-- Create index on status for filtering
CREATE INDEX idx_queries_status ON queries(status);

-- Create index on created_at for ordering
CREATE INDEX idx_queries_created_at ON queries(created_at DESC);