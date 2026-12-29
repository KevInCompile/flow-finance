import { completeText, extractJson } from '@/lib/ai/complete'
import { getAiSettings } from '@/lib/ai/settings'
import type { Sql } from '@/lib/db'
import type { CategorySource, MovementDirection } from './types'

export type CategorySuggestion = {
  categoryId: number | null
  source: CategorySource | null
}

export async function lookupLearnedCategory(
  query: Sql,
  userId: string,
  merchantKey: string | null,
): Promise<number | null> {
  if (!merchantKey) return null
  const result = await query`
    SELECT m.category_id
    FROM merchant_category_memory m
    INNER JOIN categories c ON c.id = m.category_id AND c.user_id = m.user_id
    WHERE m.user_id = ${userId} AND m.merchant_key = ${merchantKey}
    LIMIT 1
  `
  const id = result.rows[0]?.category_id
  return id == null ? null : Number(id)
}

export async function rememberMerchantCategory(
  query: Sql,
  userId: string,
  merchantKey: string | null,
  categoryId: number,
): Promise<void> {
  if (!merchantKey) return
  await query`
    INSERT INTO merchant_category_memory (user_id, merchant_key, category_id, updated_at)
    VALUES (${userId}, ${merchantKey}, ${categoryId}, NOW())
    ON CONFLICT (user_id, merchant_key)
    DO UPDATE SET category_id = EXCLUDED.category_id, updated_at = NOW()
  `
}

async function suggestCategoryWithAi(
  userId: string,
  input: {
    direction: MovementDirection
    description: string
    merchant: string | null
    amount: number
  },
): Promise<number | null> {
  try {
    const settings = await getAiSettings(userId)
    if (!settings) return null

    const { sql } = await import('@/lib/db')
    const categoriesResult = await sql`
      SELECT id, name
      FROM categories
      WHERE user_id = ${userId} AND type = ${input.direction}
      ORDER BY name
      LIMIT 40
    `
    const categories = categoriesResult.rows.map((row) => ({
      id: Number(row.id),
      name: String(row.name),
    }))
    if (!categories.length) return null

    const label = input.merchant || input.description
    const raw = await completeText({
      provider: settings.provider,
      model: settings.model,
      apiKey: settings.apiKey,
      baseURL: settings.baseUrl,
      json: true,
      system:
        'Eliges la categoría más probable de una lista. Responde solo JSON con categoryId (número de la lista o null). No inventes ids.',
      prompt: [
        `Dirección: ${input.direction}`,
        `Monto: ${input.amount}`,
        `Comercio/descripción: ${label}`,
        `Categorías: ${JSON.stringify(categories)}`,
      ].join('\n'),
    })
    const parsed = extractJson(raw)
    const categoryId = Number(parsed.categoryId)
    if (!categories.some((item) => item.id === categoryId)) return null
    return categoryId
  } catch {
    return null
  }
}

/**
 * Suggestion order: learned merchant → AI (if configured) → optional default fallback.
 * The Gmail default category is never required; missing all three yields null.
 */
export async function suggestCategory(
  query: Sql,
  input: {
    userId: string
    direction: MovementDirection
    description: string
    merchant: string | null
    merchantKey: string | null
    amount: number
    defaultCategoryId?: number | null
  },
): Promise<CategorySuggestion> {
  const learned = await lookupLearnedCategory(query, input.userId, input.merchantKey)
  if (learned != null) {
    const owned = await query`
      SELECT id FROM categories
      WHERE id = ${learned} AND user_id = ${input.userId} AND type = ${input.direction}
    `
    if (owned.rows[0]) return { categoryId: learned, source: 'learned' }
  }

  if (input.direction === 'expense' || input.direction === 'income') {
    const aiId = await suggestCategoryWithAi(input.userId, {
      direction: input.direction,
      description: input.description,
      merchant: input.merchant,
      amount: input.amount,
    })
    if (aiId != null) return { categoryId: aiId, source: 'ai' }
  }

  if (input.defaultCategoryId != null) {
    const owned = await query`
      SELECT id FROM categories
      WHERE id = ${input.defaultCategoryId}
        AND user_id = ${input.userId}
        AND type = ${input.direction}
    `
    if (owned.rows[0]) {
      return { categoryId: input.defaultCategoryId, source: 'default' }
    }
  }

  return { categoryId: null, source: null }
}
