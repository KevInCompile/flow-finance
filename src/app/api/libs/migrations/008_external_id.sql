-- Migration 008: Add external_id for idempotent integration ingestion
-- Nullable external_id with a unique index scoped per user on expenses and incomes.

ALTER TABLE expenses ADD COLUMN IF NOT EXISTS external_id TEXT;
ALTER TABLE incomes ADD COLUMN IF NOT EXISTS external_id TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_expenses_user_external_id
  ON expenses (user_id, external_id)
  WHERE external_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_incomes_user_external_id
  ON incomes (user_id, external_id)
  WHERE external_id IS NOT NULL;
