-- Pending review inbox for auto-detected movements (Gmail + iPhone Shortcut)
-- plus merchant→category memory and personal API tokens for ingest.

CREATE TABLE IF NOT EXISTS pending_movements (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  direction VARCHAR(16) NOT NULL CHECK (direction IN ('expense', 'income')),
  amount NUMERIC(15, 2) NOT NULL CHECK (amount > 0),
  description VARCHAR(100) NOT NULL DEFAULT '',
  merchant VARCHAR(100),
  merchant_key TEXT,
  movement_date DATE NOT NULL,
  account_id INT REFERENCES accounts(id) ON DELETE SET NULL,
  category_id INT REFERENCES categories(id) ON DELETE SET NULL,
  category_source VARCHAR(16) CHECK (
    category_source IS NULL OR category_source IN ('learned', 'ai', 'default')
  ),
  source VARCHAR(16) NOT NULL CHECK (source IN ('gmail', 'shortcut')),
  external_id TEXT,
  card_hint VARCHAR(32),
  status VARCHAR(16) NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'confirmed', 'discarded')
  ),
  possible_duplicate_of INT REFERENCES pending_movements(id) ON DELETE SET NULL,
  confirmed_expense_id INT REFERENCES expenses(id) ON DELETE SET NULL,
  confirmed_income_id INT REFERENCES incomes(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS pending_movements_user_external_id_uidx
  ON pending_movements (user_id, external_id)
  WHERE external_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS pending_movements_user_status_created_idx
  ON pending_movements (user_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS pending_movements_user_dedupe_idx
  ON pending_movements (user_id, amount, movement_date, status);

CREATE TABLE IF NOT EXISTS merchant_category_memory (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  merchant_key TEXT NOT NULL,
  category_id INT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, merchant_key)
);

CREATE TABLE IF NOT EXISTS personal_api_tokens (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_prefix VARCHAR(12) NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  name VARCHAR(80) NOT NULL DEFAULT 'Atajo iPhone',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_used_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS personal_api_tokens_user_active_idx
  ON personal_api_tokens (user_id)
  WHERE revoked_at IS NULL;
