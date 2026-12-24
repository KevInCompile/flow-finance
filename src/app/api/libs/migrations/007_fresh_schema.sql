CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  username TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT now()
);

CREATE TABLE IF NOT EXISTS accounts (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(50),
  value NUMERIC(15, 2),
  type VARCHAR(20)
);

CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50),
  color TEXT,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS expenses (
  id SERIAL PRIMARY KEY,
  account_id INT REFERENCES accounts(id),
  category_id INT REFERENCES categories(id),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date_register DATE DEFAULT CURRENT_DATE,
  description VARCHAR(100),
  value NUMERIC(15, 2),
  external_id TEXT
);

CREATE TABLE IF NOT EXISTS debts (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  installments INT,
  description VARCHAR(50),
  interest NUMERIC(5, 2) DEFAULT 0,
  total_amount INT,
  pay_date INT,
  start_date DATE,
  accumulated_interest NUMERIC(15, 2) DEFAULT 0,
  last_interest_calculation DATE DEFAULT CURRENT_DATE
);

CREATE TABLE IF NOT EXISTS payments (
  id SERIAL PRIMARY KEY,
  debts_id INT REFERENCES debts(id),
  payment_type VARCHAR(50),
  pay_value NUMERIC(15, 2),
  pay_day DATE DEFAULT CURRENT_DATE,
  capital_paid NUMERIC(15, 2) DEFAULT 0,
  interest_paid NUMERIC(15, 2) DEFAULT 0
);

CREATE TABLE IF NOT EXISTS incomes (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type_income VARCHAR(50),
  account_id INT REFERENCES accounts(id),
  value NUMERIC(15, 2),
  date VARCHAR(20),
  external_id TEXT
);

CREATE TABLE IF NOT EXISTS exchanges (
  id SERIAL PRIMARY KEY,
  from_account_id INTEGER REFERENCES accounts(id),
  to_account_id INTEGER REFERENCES accounts(id),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  value INT,
  date DATE DEFAULT CURRENT_DATE
);

CREATE TABLE IF NOT EXISTS saving_goals (
  id SERIAL PRIMARY KEY,
  money_saved NUMERIC(15, 2),
  goal NUMERIC(15, 2),
  name_goal VARCHAR(50),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS saving_goals_register (
  id SERIAL PRIMARY KEY,
  saving_goal_id INT REFERENCES saving_goals(id),
  account_id INT REFERENCES accounts(id),
  amount NUMERIC(15, 2),
  date_register DATE DEFAULT CURRENT_DATE
);

CREATE TABLE IF NOT EXISTS user_currency_preferences (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  currency VARCHAR(3) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS salary_settings (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  salary_net_monthly NUMERIC(15, 2) NOT NULL,
  pay_frequency TEXT NOT NULL,
  hire_date DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS user_ai_settings (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  model TEXT NOT NULL,
  base_url TEXT,
  api_key_encrypted TEXT NOT NULL,
  updated_at TIMESTAMP DEFAULT now()
);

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

CREATE UNIQUE INDEX IF NOT EXISTS expenses_user_external_id_uidx
  ON expenses (user_id, external_id)
  WHERE external_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS incomes_user_external_id_uidx
  ON incomes (user_id, external_id)
  WHERE external_id IS NOT NULL;
