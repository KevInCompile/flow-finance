ALTER TABLE user_currency_preferences
  ADD COLUMN IF NOT EXISTS period_start_day SMALLINT NOT NULL DEFAULT 1
  CHECK (period_start_day >= 1 AND period_start_day <= 31);
