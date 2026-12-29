import { isSafeInternalHref } from '@/lib/safe-href'

export const NEWS_LAST_SEEN_KEY = 'newsLastSeenVersion'
export const NEWS_WELCOME_DISMISSED_KEY = 'newsWelcomeDismissed'
export const NEWS_SEEN_EVENT = 'news-seen-changed'

export type NewsKind = 'feature' | 'improvement'

export type NewsItem = {
  id: string
  version: string | null
  date: string
  kind: NewsKind
  title: string
  body: string
  where: string
  href: string
  cta?: 'Probar' | 'Ver'
}

export type NewsBasic = {
  id: string
  title: string
  body: string
  where: string
  href: string
}

const MONTHS_SHORT = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
] as const

/** Static product news — newest first after sorting. */
export const NEWS_ITEMS: NewsItem[] = [
  {
    id: 'shared-iphone-shortcut',
    version: '1.19.0',
    date: '2026-12-29',
    kind: 'feature',
    title: 'Instala el atajo de iPhone listo para usar',
    body: 'Con un token activo puedes instalar el atajo compartido, pegar tu token y activar la automatización de Wallet para enviar pagos en tienda a Por revisar.',
    where: 'Configuración › Atajo de iPhone',
    href: '/private/settings',
    cta: 'Probar',
  },
  {
    id: 'custom-period-start',
    version: '1.18.0',
    date: '2026-12-29',
    kind: 'feature',
    title: 'Elige el día en que empieza tu mes',
    body: 'Si te pagan el 28 o el 15, el Resumen puede seguir tu ciclo real: saldo, actividad, transacciones y consejo del periodo.',
    where: 'Configuración › Dinero',
    href: '/private/settings',
    cta: 'Probar',
  },
  {
    id: 'review-inbox',
    version: '1.16.0',
    date: '2026-12-29',
    kind: 'feature',
    title: 'Revisa tus gastos antes de registrarlos',
    body: 'Los movimientos que llegan desde Gmail o el Atajo de iPhone esperan en Por revisar. Confírmalos, corrígelos o descártalos con un toque, sin afectar tu saldo hasta que decidas.',
    where: 'Aviso en Resumen o Configuración',
    href: '/private/review',
    cta: 'Probar',
  },
  {
    id: 'panel-redesign',
    version: '1.15.0',
    date: '2026-12-28',
    kind: 'improvement',
    title: 'Un diseño más claro en todo el panel',
    body: 'Navegación, Resumen y las demás secciones tienen un aspecto renovado en computador y celular.',
    where: 'Menú › Resumen',
    href: '/private/profile',
    cta: 'Ver',
  },
  {
    id: 'fixed-expenses',
    version: '1.13.0',
    date: '2026-12-28',
    kind: 'feature',
    title: 'Organiza tus pagos recurrentes',
    body: 'Registra arriendo, servicios y suscripciones, y mira qué ya pagaste y qué falta este mes.',
    where: 'Menú › Gastos fijos',
    href: '/private/fixed-expenses',
    cta: 'Probar',
  },
  {
    id: 'edit-categories',
    version: '1.11.0',
    date: '2026-12-28',
    kind: 'improvement',
    title: 'Edita tus categorías cuando quieras',
    body: 'Cambia el nombre o el color de una categoría y marca si es de gasto o de ingreso.',
    where: 'Menú › Categorías',
    href: '/private/categories',
    cta: 'Probar',
  },
  {
    id: 'notifications-bell',
    version: '1.10.0',
    date: '2026-12-28',
    kind: 'feature',
    title: 'No pierdas de vista pagos y metas',
    body: 'La campana reúne avisos de deudas, metas, Gmail y gastos fijos en un solo lugar.',
    where: 'Campana › Notificaciones',
    href: '/private/notifications',
    cta: 'Probar',
  },
  {
    id: 'gmail-connect',
    version: null,
    date: '2026-12-24',
    kind: 'feature',
    title: 'Detecta movimientos desde tu Gmail',
    body: 'Conecta Gmail para encontrar avisos de Davivienda, Nequi y Bancolombia sin registrarlos a mano.',
    where: 'Menú › Configuración › Gmail',
    href: '/private/settings',
    cta: 'Probar',
  },
]

export const NEWS_BASICS: NewsBasic[] = [
  {
    id: 'register-moves',
    title: 'Registra gastos e ingresos',
    body: 'Anota cada movimiento y mira tu saldo del mes.',
    where: 'Resumen',
    href: '/private/profile',
  },
  {
    id: 'accounts-debts',
    title: 'Ordena cuentas y deudas',
    body: 'Lleva el saldo de cada cuenta y tus pagos pendientes.',
    where: 'Cuentas · Deudas',
    href: '/private/accounts',
  },
  {
    id: 'saving-goals',
    title: 'Ahorra con metas',
    body: 'Define una meta y registra lo que vas guardando.',
    where: 'Metas de ahorro',
    href: '/private/saving-goals',
  },
  {
    id: 'categories',
    title: 'Clasifica con categorías',
    body: 'Agrupa tus gastos para entender en qué se va tu dinero.',
    where: 'Categorías',
    href: '/private/categories',
  },
]

export type SemverParts = { major: number; minor: number; patch: number }

export function parseSemver(version: string): SemverParts | null {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version.trim())
  if (!match) return null
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
  }
}

/** Positive if a > b, negative if a < b, 0 if equal. Invalid versions sort last. */
export function compareSemver(a: string, b: string): number {
  const pa = parseSemver(a)
  const pb = parseSemver(b)
  if (!pa && !pb) return 0
  if (!pa) return -1
  if (!pb) return 1
  if (pa.major !== pb.major) return pa.major - pb.major
  if (pa.minor !== pb.minor) return pa.minor - pb.minor
  return pa.patch - pb.patch
}

export function sortNewsItems(items: NewsItem[]): NewsItem[] {
  return [...items].sort((left, right) => {
    if (left.version == null && right.version == null) {
      return right.date.localeCompare(left.date)
    }
    if (left.version == null) return 1
    if (right.version == null) return -1
    return compareSemver(right.version, left.version)
  })
}

export function getSortedNews(): NewsItem[] {
  return sortNewsItems(NEWS_ITEMS)
}

export function getFeaturedNews(): NewsItem | null {
  return getSortedNews()[0] ?? null
}

export function getNewsHistory(): NewsItem[] {
  return getSortedNews().slice(1)
}

export function getLatestNewsVersion(): string | null {
  for (const item of getSortedNews()) {
    if (item.version) return item.version
  }
  return null
}

/** True when latest major/minor is newer than lastSeen (patches alone do not count). */
export function isMajorOrMinorNewer(latest: string, lastSeen: string): boolean {
  const next = parseSemver(latest)
  const prev = parseSemver(lastSeen)
  if (!next || !prev) return false
  if (next.major !== prev.major) return next.major > prev.major
  return next.minor > prev.minor
}

export function hasUnreadNews(
  lastSeenVersion: string | null | undefined,
  latestVersion: string | null = getLatestNewsVersion(),
): boolean {
  if (!latestVersion) return false
  if (lastSeenVersion == null || lastSeenVersion === '') return true
  return isMajorOrMinorNewer(latestVersion, lastSeenVersion)
}

export function formatNewsDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate)
  if (!match) return isoDate
  const day = Number(match[3])
  const month = Number(match[2])
  const year = match[1]
  if (month < 1 || month > 12) return isoDate
  return `${day} ${MONTHS_SHORT[month - 1]} ${year}`
}

export function kindLabel(kind: NewsKind): string {
  return kind === 'feature' ? 'Función nueva' : 'Mejora'
}

export function assertNewsHrefsSafe(items: { href: string }[] = NEWS_ITEMS): void {
  for (const item of items) {
    if (!isSafeInternalHref(item.href)) {
      throw new Error(`Unsafe news href: ${item.href}`)
    }
  }
}

assertNewsHrefsSafe(NEWS_ITEMS)
assertNewsHrefsSafe(NEWS_BASICS)
