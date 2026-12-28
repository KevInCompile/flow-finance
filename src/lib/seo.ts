/** SEO helpers and shared brand copy for Ghost Finance (Colombia / LatAm). */

export const DEFAULT_SITE_URL = 'https://flow-finance-pink.vercel.app'

export const SITE_NAME = 'Ghost Finance'

export const SITE_TAGLINE =
  'Control de finanzas personales, gastos y deudas'

export const SITE_TITLE_DEFAULT =
  'Ghost Finance — Control de finanzas personales, gastos y deudas'

export const SITE_DESCRIPTION =
  'Ghost Finance te ayuda a controlar tus finanzas personales: gastos, ingresos, deudas, cuentas y metas de ahorro, con sincronización de movimientos desde Gmail. Hecho para Colombia y Latinoamérica.'

export const SITE_KEYWORDS = [
  'Ghost Finance',
  'finanzas personales',
  'control de gastos',
  'ingresos y egresos',
  'deudas',
  'metas de ahorro',
  'cuentas bancarias',
  'presupuesto personal',
  'sincronización Gmail',
  'finanzas Colombia',
  'Latinoamérica',
] as const

/**
 * Resolves the public site origin for canonicals, sitemap and robots.
 * Prefers NEXT_PUBLIC_APP_URL, then APP_URL, then the production default.
 * Strips a trailing slash and falls back when the value is not a valid http(s) URL.
 */
export function getSiteUrl(
  env: NodeJS.ProcessEnv = process.env,
): string {
  const raw =
    env.NEXT_PUBLIC_APP_URL?.trim() ||
    env.APP_URL?.trim() ||
    DEFAULT_SITE_URL

  const candidate = raw.replace(/\/+$/, '')

  try {
    const url = new URL(candidate)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return DEFAULT_SITE_URL
    }
    const path = url.pathname.replace(/\/+$/, '')
    return `${url.origin}${path === '/' ? '' : path}`
  } catch {
    return DEFAULT_SITE_URL
  }
}

/** Escape JSON for embedding in `<script type="application/ld+json">`. */
export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}
