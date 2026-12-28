ALTER TABLE categories ADD COLUMN IF NOT EXISTS type VARCHAR(16) NOT NULL DEFAULT 'expense' CHECK (type IN ('expense', 'income'));
