import { sql, withTransaction } from "@/lib/db";
import { accountType } from "../types/account.type";

const INSERT_ACCOUNTS = (account: accountType) =>
  sql`INSERT INTO accounts (user_id, name, value, type) VALUES (${account.user_id}, ${account.name}, ${account.value}, ${account.type})`;

const GET_LAST_ACCOUNT = (user_id: string) =>
  sql`SELECT * FROM accounts WHERE user_id = ${user_id} ORDER BY Id DESC LIMIT 1`;

const GET_ACCOUNTS = (user_id: string) => sql`SELECT *
FROM accounts
WHERE user_id = ${user_id}
ORDER BY
  CASE type
    WHEN 'main' THEN 1
    WHEN 'savings' THEN 2
    WHEN 'investment' THEN 3
    ELSE 4
  END;`;

const UPDATE_ACCOUNT = (account: accountType) =>
  sql`UPDATE accounts SET Name = ${account.name}, Value = ${account.value} WHERE id = ${account.id} and user_id = ${account.user_id}`;

const DELETE_ACCOUNT = async (account: accountType) => {
  await withTransaction(async (query) => {
    const ownership = await query`
      SELECT id FROM accounts WHERE Id = ${account.id} AND user_id = ${account.user_id}
    `
    if (!ownership.rowCount) {
      throw new Error('Account not found')
    }

    await query`
      DELETE FROM incomes WHERE account_id = ${account.id} AND user_id = ${account.user_id}
    `
    await query`
      DELETE FROM expenses WHERE account_id = ${account.id} AND user_id = ${account.user_id}
    `
    await query`
      DELETE FROM saving_goals_register WHERE account_id = ${account.id}
    `
    await query`
      DELETE FROM exchanges
      WHERE user_id = ${account.user_id}
        AND (from_account_id = ${account.id} OR to_account_id = ${account.id})
    `

    const deleted = await query`
      DELETE FROM accounts WHERE Id = ${account.id} AND user_id = ${account.user_id}
    `
    if (!deleted.rowCount) {
      throw new Error('Account not found')
    }
  })
}

export {
  INSERT_ACCOUNTS,
  GET_LAST_ACCOUNT,
  GET_ACCOUNTS,
  UPDATE_ACCOUNT,
  DELETE_ACCOUNT,
};
