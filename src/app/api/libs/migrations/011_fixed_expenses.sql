-- Fixed expenses (recurring charges) and per-period run ledger

CREATE TABLE IF NOT EXISTS fixed_expenses (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  account_id INT REFERENCES accounts(id) ON DELETE SET NULL,
  category_id INT REFERENCES categories(id) ON DELETE SET NULL,
  name VARCHAR(100) NOT NULL,
  amount NUMERIC(15, 2) NOT NULL CHECK (amount > 0),
  amount_mode VARCHAR(16) NOT NULL DEFAULT 'fixed' CHECK (amount_mode IN ('fixed', 'variable')),
  frequency VARCHAR(16) NOT NULL DEFAULT 'monthly' CHECK (frequency IN ('weekly', 'biweekly', 'monthly', 'yearly')),
  anchor_day SMALLINT NOT NULL CHECK (anchor_day BETWEEN 1 AND 31),
  anchor_month SMALLINT CHECK (anchor_month BETWEEN 1 AND 12),
  start_date DATE NOT NULL,
  end_date DATE,
  auto_debit BOOLEAN NOT NULL DEFAULT true,
  status VARCHAR(16) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'ended')),
  next_due_date DATE NOT NULL,
  remind_days_before SMALLINT NOT NULL DEFAULT 2 CHECK (remind_days_before BETWEEN 0 AND 7),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fixed_expense_runs (
  id SERIAL PRIMARY KEY,
  fixed_expense_id INT NOT NULL REFERENCES fixed_expenses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  period_key VARCHAR(32) NOT NULL,
  due_date DATE NOT NULL,
  expected_amount NUMERIC(15, 2) NOT NULL,
  charged_amount NUMERIC(15, 2),
  status VARCHAR(24) NOT NULL CHECK (status IN ('charged', 'pending', 'skipped', 'missed', 'failed')),
  reason VARCHAR(64),
  expense_id INT REFERENCES expenses(id) ON DELETE SET NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (fixed_expense_id, period_key)
);

CREATE INDEX IF NOT EXISTS fixed_expenses_user_status_due_idx
  ON fixed_expenses (user_id, status, next_due_date);

CREATE INDEX IF NOT EXISTS fixed_expense_runs_user_status_due_idx
  ON fixed_expense_runs (user_id, status, due_date);
