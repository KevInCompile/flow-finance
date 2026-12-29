export const PRIVATE_NAV = [
  { href: '/private/profile', title: 'Resumen', breadcrumb: 'Resumen' },
  { href: '/private/accounts', title: 'Cuentas', breadcrumb: 'Cuentas' },
  { href: '/private/debts', title: 'Deudas', breadcrumb: 'Deudas' },
  {
    href: '/private/fixed-expenses',
    title: 'Gastos fijos',
    breadcrumb: 'Gastos fijos',
  },
  {
    href: '/private/saving-goals',
    title: 'Metas de ahorro',
    breadcrumb: 'Metas de ahorro',
  },
  { href: '/private/categories', title: 'Categorías', breadcrumb: 'Categorías' },
  { href: '/private/blog', title: 'Blog', breadcrumb: 'Blog' },
  {
    href: '/private/settings',
    title: 'Configuración',
    breadcrumb: 'Configuración',
  },
] as const

export const PRIVATE_PAGE_META = {
  '/private/notifications': {
    title: 'Notificaciones',
    breadcrumb: 'Notificaciones',
  },
  '/private/review': {
    title: 'Por revisar',
    breadcrumb: 'Por revisar',
  },
  '/private/news': {
    title: 'Novedades',
    breadcrumb: 'Novedades',
  },
} as const

export const QUICK_LINKS = [
  { href: '/private/profile', title: 'Resumen' },
  { href: '/private/accounts', title: 'Cuentas' },
  { href: '/private/debts', title: 'Deudas' },
  { href: '/private/saving-goals', title: 'Metas' },
] as const

export const CURRENCY_LABELS: Record<string, string> = {
  USD: 'Dólar estadounidense',
  EUR: 'Euro',
  GBP: 'Libra esterlina',
  COP: 'Peso colombiano',
  MXN: 'Peso mexicano',
  ARS: 'Peso argentino',
  BRL: 'Real brasileño',
  CLP: 'Peso chileno',
  PEN: 'Sol peruano',
}

export function formatCurrencyDisplay(code: string): string {
  const label = CURRENCY_LABELS[code] ?? code
  return `${code} · ${label}`
}

export function getSectionFromPath(pathname: string) {
  const pageMeta =
    PRIVATE_PAGE_META[pathname as keyof typeof PRIVATE_PAGE_META] ??
    Object.entries(PRIVATE_PAGE_META).find(
      ([href]) => pathname.startsWith(`${href}/`),
    )?.[1]
  if (pageMeta) return pageMeta

  const exact = PRIVATE_NAV.find((item) => item.href === pathname)
  if (exact) return exact
  return (
    PRIVATE_NAV.find(
      (item) =>
        item.href !== '/private/profile' && pathname.startsWith(item.href),
    ) ?? PRIVATE_NAV[0]
  )
}

export function isNavActive(pathname: string, href: string): boolean {
  if (href === '/private/profile') {
    return pathname === '/private/profile' || pathname === '/private'
  }
  return pathname === href || pathname.startsWith(`${href}/`)
}
