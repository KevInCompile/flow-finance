# Integration API (token ingest)

Token-protected endpoints so an external personal assistant can log bank-email and manual transactions without a Google browser session.

## Environment variables (Vercel)

| Variable | Purpose |
| --- | --- |
| `INGEST_TOKEN` | Shared secret. Send as `Authorization: Bearer <token>`. |
| `INGEST_USER_EMAIL` | Owner email in `users.email`; all writes use that user's `id`. |

Both are required. Missing config returns `500`. Wrong/missing token returns `401`.

## Apply migration (external_id)

Adds nullable `external_id` plus unique indexes `(user_id, external_id)` on `expenses` and `incomes`.

```bash
curl -sS -H "Authorization: Bearer $INGEST_TOKEN" \
  "https://YOUR_HOST/api/migrations?file=008_external_id.sql"
```

Default without `?file=` is also `008_external_id.sql`. The migrations route requires the same Bearer token.

SQL file: `src/app/api/libs/migrations/008_external_id.sql`.

## Endpoints

### GET `/api/integrations`

Accounts (`id`, `name`, `type`, `value`), categories (`id`, `name`, `color`), and recent expenses/incomes.

```bash
curl -sS -H "Authorization: Bearer $INGEST_TOKEN" \
  "https://YOUR_HOST/api/integrations?recentLimit=20"
```

### POST `/api/integrations/transactions`

Create expense or income. Optional `externalId` is idempotent (duplicate returns `200` with `{ "duplicate": true, "transaction": ... }` and does not change balances again).

Account/category may be IDs or case-insensitive names.

**Expense**

```bash
curl -sS -X POST -H "Authorization: Bearer $INGEST_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "expense",
    "value": 45000,
    "accountName": "Bancolombia",
    "categoryName": "Por confirmar",
    "description": "Compra POS",
    "date": "2026-12-28",
    "externalId": "gmail-msg-abc123"
  }' \
  "https://YOUR_HOST/api/integrations/transactions"
```

**Income**

```bash
curl -sS -X POST -H "Authorization: Bearer $INGEST_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "income",
    "value": 1000000,
    "accountId": 1,
    "typeIncome": "Salario",
    "date": "2026-12-28",
    "externalId": "manual-2026-12-28-salary"
  }' \
  "https://YOUR_HOST/api/integrations/transactions"
```

### PATCH `/api/integrations/transactions`

Recategorize an expense (`categoryId` / `categoryName`) or update income `typeIncome`, by `id` or `externalId`.

```bash
curl -sS -X PATCH -H "Authorization: Bearer $INGEST_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "expense",
    "externalId": "gmail-msg-abc123",
    "categoryName": "Comida"
  }' \
  "https://YOUR_HOST/api/integrations/transactions"
```
