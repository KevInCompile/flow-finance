import { sql } from "@/lib/db";
import { authMiddleware } from "../middleware/auth";
import { handleSuccess } from "../utils/handleSuccess";
import { handleError } from "../utils/handleError";

const FREQUENCIES = ['weekly', 'biweekly', 'monthly']

const saveSalary = async (user_id: string, salary_net_monthly: number, hire_date: string, pay_frequency: string) => {
  const existing = await sql`SELECT id FROM salary_settings WHERE user_id = ${user_id} LIMIT 1`
  if (existing.rows[0]) {
    return sql`
      UPDATE salary_settings
      SET salary_net_monthly = ${salary_net_monthly},
          pay_frequency = ${pay_frequency},
          hire_date = ${hire_date}
      WHERE user_id = ${user_id}
      RETURNING *`
  }
  return sql`
    INSERT INTO salary_settings (user_id, salary_net_monthly, pay_frequency, hire_date)
    VALUES (${user_id}, ${salary_net_monthly}, ${pay_frequency}, ${hire_date})
    RETURNING *`
};

export const POST = authMiddleware(async (request, session) => {
  try {
    const body = await request.json();
    const salary_net_monthly = Number(body?.salary_net_monthly)
    const hire_date = String(body?.hire_date ?? '').slice(0, 10)
    const pay_frequency = String(body?.pay_frequency ?? '')
    if (!Number.isFinite(salary_net_monthly) || salary_net_monthly <= 0) {
      return handleError('Escribe un salario mayor a cero', 400)
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(hire_date)) {
      return handleError('La fecha de ingreso no es válida', 400)
    }
    if (!FREQUENCIES.includes(pay_frequency)) {
      return handleError('Elige una frecuencia de pago', 400)
    }
    const salary = await saveSalary(session.user?.id!, salary_net_monthly, hire_date, pay_frequency);
    const result = salary.rows[0];

    return handleSuccess("Salary settings created successfully", 201, result);
  } catch (error) {
    console.error("Error creating salary settings:", error);
    return handleError(error, 500);
  }
});

export const GET = authMiddleware(async (request, session) => {
  try {
    const results = await sql`SELECT * FROM salary_settings where user_id = ${session.user.id}`
    return handleSuccess("Consult successly", 201, results.rows[0])
  } catch (error) {
    console.error('[salary]', error)
    return handleError(error, 500)
  }
})
