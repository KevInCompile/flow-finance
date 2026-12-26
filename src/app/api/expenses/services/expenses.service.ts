import { sql, type Sql } from '@/lib/db'
import { expenseModel } from '../models/insert.model'

const GET_EXPENSES = (user_id: string | null | undefined) => sql`
    SELECT e.id, a.name AS AccountName, a.id as AccountId, c.name AS CategoryName,
    e.user_id, e.date_register, e.description, e.value, c.color
    FROM expenses AS e
    INNER JOIN accounts AS a ON e.account_id = a.id AND a.user_id = e.user_id
    INNER JOIN categories AS c ON e.category_id = c.id AND c.user_id = e.user_id
    WHERE e.user_id=${user_id}`

const INSERT_EXPENSE = (
  expense: expenseModel,
  query: Sql = sql,
) => query`INSERT INTO expenses (account_id, category_id, user_id, description, value, date_register)
  VALUES (${expense.accountid}, ${expense.categoryid}, ${expense.user_id}, ${expense.description}, ${expense.value}, ${expense.date})`

const UPDATE_ACCOUNT_EXPENSE = (expense: expenseModel, query: Sql = sql) => query`UPDATE accounts
  SET Value = Value - ${expense.value}
  WHERE id = ${expense.accountid} AND user_id = ${expense.user_id}`

const SELECT_EXPENSES_ACCOUNTS = (user_id: string, query: Sql = sql) => query`
    SELECT e.id, a.name AS AccountName, c.name AS CategoryName, a.id as accountid,
    e.user_id, e.date_register, e.description, e.value
    FROM expenses AS e
    INNER JOIN accounts AS a ON e.account_id = a.id AND a.user_id = e.user_id
    INNER JOIN categories AS c ON e.category_id = c.id AND c.user_id = e.user_id
    WHERE e.user_id=${user_id}
    ORDER BY e.id DESC
    LIMIT 1`

const SELECT_EXPENSES = (id: string, user_id?: string | null, query: Sql = sql) =>
  user_id
    ? query`SELECT * FROM expenses WHERE id = ${id} AND user_id = ${user_id}`
    : query`SELECT * FROM expenses WHERE id = ${id}`

const RETURN_EXPENSE = (expense: any, query: Sql = sql) =>
  query`UPDATE accounts SET value = value + ${parseFloat(expense.value)} WHERE id = ${expense.account_id} and user_id = ${expense.user_id}`

const DELETE_EXPENSE = (expense: any, query: Sql = sql) =>
  query`DELETE FROM expenses WHERE Id = ${expense.id} and user_id = ${expense.user_id}`

const VERIFY_ACCOUNT_OWNERSHIP = (accountId: string, userId: string, query: Sql = sql) =>
  query`SELECT id FROM accounts WHERE id = ${accountId} AND user_id = ${userId}`

const VERIFY_CATEGORY_OWNERSHIP = (categoryId: string, userId: string, query: Sql = sql) =>
  query`SELECT id FROM categories WHERE id = ${categoryId} AND user_id = ${userId}`

export {
  GET_EXPENSES,
  INSERT_EXPENSE,
  UPDATE_ACCOUNT_EXPENSE,
  SELECT_EXPENSES_ACCOUNTS,
  SELECT_EXPENSES,
  RETURN_EXPENSE,
  DELETE_EXPENSE,
  VERIFY_ACCOUNT_OWNERSHIP,
  VERIFY_CATEGORY_OWNERSHIP,
}
