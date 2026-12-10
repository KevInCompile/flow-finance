import { sql, withTransaction, type Sql } from '@/lib/db'

function day(offset: number) {
  const date = new Date()
  date.setDate(date.getDate() - offset)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const dayOfMonth = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${dayOfMonth}`
}

async function insertDemo(query: Sql, userId: string) {
  const { rows: accounts } = await query`
    INSERT INTO accounts (user_id, name, value, type)
    VALUES
      (${userId}, 'Bancolombia', 2450000, 'main'),
      (${userId}, 'Efectivo', 180000, 'savings'),
      (${userId}, 'Nequi', 640000, 'main'),
      (${userId}, 'Inversiones', 1500000, 'investment')
    RETURNING id, name
  `
  const account = (name: string) => accounts.find((row) => row.name === name)?.id
  const bank = account('Bancolombia')
  const cash = account('Efectivo')
  const nequi = account('Nequi')
  const invest = account('Inversiones')

  const { rows: categories } = await query`
    INSERT INTO categories (name, color, user_id)
    VALUES
      ('Mercado', '#22c55e', ${userId}),
      ('Comida', '#f97316', ${userId}),
      ('Transporte', '#38bdf8', ${userId}),
      ('Casa', '#a855f7', ${userId}),
      ('Salud', '#ef4444', ${userId}),
      ('Servicios', '#eab308', ${userId}),
      ('Ocio', '#ec4899', ${userId}),
      ('Mascota', '#14b8a6', ${userId})
    RETURNING id, name
  `
  const category = (name: string) => categories.find((row) => row.name === name)?.id

  await query`
    INSERT INTO expenses (account_id, category_id, user_id, description, value, date_register)
    VALUES
      (${bank}, ${category('Mercado')}, ${userId}, 'Mercado del mes', 186000, ${day(8)}),
      (${cash}, ${category('Comida')}, ${userId}, 'Almuerzo', 18000, ${day(5)}),
      (${bank}, ${category('Transporte')}, ${userId}, 'Transporte', 24000, ${day(3)}),
      (${bank}, ${category('Casa')}, ${userId}, 'Arriendo', 900000, ${day(1)}),
      (${cash}, ${category('Comida')}, ${userId}, 'Café', 9500, ${day(0)}),
      (${bank}, ${category('Mercado')}, ${userId}, 'Supermercado', 92000, ${day(2)}),
      (${cash}, ${category('Salud')}, ${userId}, 'Droguería', 34000, ${day(4)}),
      (${nequi}, ${category('Ocio')}, ${userId}, 'Netflix', 18900, ${day(6)}),
      (${bank}, ${category('Transporte')}, ${userId}, 'Gasolina', 80000, ${day(6)}),
      (${cash}, ${category('Comida')}, ${userId}, 'Cena', 65000, ${day(7)}),
      (${bank}, ${category('Servicios')}, ${userId}, 'Internet', 79000, ${day(8)}),
      (${nequi}, ${category('Transporte')}, ${userId}, 'Uber', 14500, ${day(1)}),
      (${cash}, ${category('Mascota')}, ${userId}, 'Comida del gato', 42000, ${day(3)}),
      (${bank}, ${category('Casa')}, ${userId}, 'Servicios del apto', 210000, ${day(12)}),
      (${bank}, ${category('Mercado')}, ${userId}, 'Mercado semanal', 134000, ${day(16)}),
      (${cash}, ${category('Comida')}, ${userId}, 'Almuerzos de la semana', 86000, ${day(18)}),
      (${nequi}, ${category('Ocio')}, ${userId}, 'Cine', 28000, ${day(20)}),
      (${bank}, ${category('Transporte')}, ${userId}, 'Transmilenio', 16000, ${day(22)}),
      (${bank}, ${category('Casa')}, ${userId}, 'Arriendo', 900000, ${day(32)}),
      (${bank}, ${category('Mercado')}, ${userId}, 'Mercado', 158000, ${day(36)}),
      (${cash}, ${category('Comida')}, ${userId}, 'Restaurante', 72000, ${day(34)}),
      (${bank}, ${category('Servicios')}, ${userId}, 'Energía', 98000, ${day(38)}),
      (${nequi}, ${category('Salud')}, ${userId}, 'Consulta', 80000, ${day(40)}),
      (${cash}, ${category('Ocio')}, ${userId}, 'Salida', 54000, ${day(45)}),
      (${bank}, ${category('Mascota')}, ${userId}, 'Veterinario', 120000, ${day(48)}),
      (${bank}, ${category('Casa')}, ${userId}, 'Arriendo', 900000, ${day(62)}),
      (${bank}, ${category('Mercado')}, ${userId}, 'Mercado', 141000, ${day(66)}),
      (${cash}, ${category('Comida')}, ${userId}, 'Desayunos', 36000, ${day(58)}),
      (${bank}, ${category('Servicios')}, ${userId}, 'Agua', 54000, ${day(60)}),
      (${nequi}, ${category('Transporte')}, ${userId}, 'Taxi', 22000, ${day(55)}),
      (${invest}, ${category('Ocio')}, ${userId}, 'Curso', 89000, ${day(50)})
  `

  await query`
    INSERT INTO incomes (user_id, type_income, account_id, value, date)
    VALUES
      (${userId}, 'Salario', ${bank}, 3200000, ${day(9)}),
      (${userId}, 'Salario', ${bank}, 3200000, ${day(40)}),
      (${userId}, 'Salario', ${bank}, 3200000, ${day(70)}),
      (${userId}, 'Freelance', ${nequi}, 450000, ${day(6)}),
      (${userId}, 'Venta', ${cash}, 120000, ${day(22)})
  `

  const { rows: debts } = await query`
    INSERT INTO debts (user_id, installments, description, interest, total_amount, pay_date, start_date, accumulated_interest)
    VALUES
      (${userId}, 12, 'Préstamo', 1.8, 4800000, 15, ${day(40)}, 0),
      (${userId}, 18, 'Tarjeta', 2.4, 2100000, 10, ${day(180)}, 86000),
      (${userId}, 6, 'Celular', 0, 1800000, 5, ${day(95)}, 0)
    RETURNING id, description
  `
  const debt = (name: string) => debts.find((row) => row.description === name)?.id

  await query`
    INSERT INTO payments (debts_id, payment_type, pay_value, pay_day, capital_paid, interest_paid)
    VALUES
      (${debt('Préstamo')}, 'Pago regular', 420000, ${day(25)}, 350000, 70000),
      (${debt('Préstamo')}, 'Pago regular', 420000, ${day(55)}, 356000, 64000),
      (${debt('Tarjeta')}, 'Pago regular', 180000, ${day(10)}, 140000, 40000),
      (${debt('Tarjeta')}, 'Pago regular', 180000, ${day(40)}, 142000, 38000),
      (${debt('Tarjeta')}, 'Pago regular', 180000, ${day(70)}, 145000, 35000),
      (${debt('Celular')}, 'Pago regular', 300000, ${day(35)}, 300000, 0),
      (${debt('Celular')}, 'Pago regular', 300000, ${day(65)}, 300000, 0)
  `

  const { rows: goals } = await query`
    INSERT INTO saving_goals (money_saved, goal, name_goal, user_id)
    VALUES
      (800000, 2500000, 'Viaje', ${userId}),
      (1200000, 6000000, 'Emergencia', ${userId}),
      (450000, 1800000, 'Computador', ${userId})
    RETURNING id, name_goal
  `
  const goal = (name: string) => goals.find((row) => row.name_goal === name)?.id

  await query`
    INSERT INTO saving_goals_register (saving_goal_id, account_id, amount, date_register)
    VALUES
      (${goal('Viaje')}, ${bank}, 200000, ${day(20)}),
      (${goal('Emergencia')}, ${bank}, 300000, ${day(15)}),
      (${goal('Emergencia')}, ${invest}, 200000, ${day(44)})
  `

  await query`
    INSERT INTO exchanges (from_account_id, to_account_id, user_id, value, date)
    VALUES
      (${bank}, ${cash}, ${userId}, 200000, ${day(11)}),
      (${bank}, ${nequi}, ${userId}, 150000, ${day(27)})
  `

  await query`
    INSERT INTO user_currency_preferences (user_id, currency)
    VALUES (${userId}, 'COP')
    ON CONFLICT (user_id) DO NOTHING
  `

  await query`
    INSERT INTO salary_settings (user_id, salary_net_monthly, pay_frequency, hire_date)
    VALUES (${userId}, 3200000, 'monthly', ${day(400)})
  `
}

export async function seedDemoIfEmpty(userId: string) {
  const { rows } = await sql`SELECT id FROM accounts WHERE user_id = ${userId} LIMIT 1`
  if (rows.length > 0) return

  await withTransaction(async (query) => {
    await query`SELECT pg_advisory_xact_lock(hashtext(${userId}))`
    const existing = await query`SELECT id FROM accounts WHERE user_id = ${userId} LIMIT 1`
    if (existing.rows.length > 0) return
    await insertDemo(query, userId)
  })
}
