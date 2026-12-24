-- Per-user Gmail OAuth connections for bank email import
CREATE TABLE IF NOT EXISTS user_gmail_connections (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  gmail_email TEXT NOT NULL,
  access_token_encrypted TEXT NOT NULL,
  refresh_token_encrypted TEXT NOT NULL,
  token_expiry TIMESTAMPTZ,
  default_account_id INT REFERENCES accounts(id) ON DELETE SET NULL,
  default_category_id INT REFERENCES categories(id) ON DELETE SET NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  last_synced_at TIMESTAMPTZ,
  last_sync_status TEXT,
  last_sync_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Idempotent import keys (Gmail message id) on expenses / incomes
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS external_id TEXT;
ALTER TABLE incomes ADD COLUMN IF NOT EXISTS external_id TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS expenses_user_external_id_uidx
  ON expenses (user_id, external_id)
  WHERE external_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS incomes_user_external_id_uidx
  ON incomes (user_id, external_id)
  WHERE external_id IS NOT NULL;
