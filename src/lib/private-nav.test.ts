import { describe, expect, it } from 'vitest'
import {
  CURRENCY_LABELS,
  formatCurrencyDisplay,
  getSectionFromPath,
  isNavActive,
  PRIVATE_NAV,
  QUICK_LINKS,
} from './private-nav'

describe('private navigation map', () => {
  it('exposes eight private routes with titles and breadcrumbs', () => {
    expect(PRIVATE_NAV).toHaveLength(8)
    expect(PRIVATE_NAV.map((item) => item.href)).toEqual([
      '/private/profile',
      '/private/accounts',
      '/private/debts',
      '/private/fixed-expenses',
      '/private/saving-goals',
      '/private/categories',
      '/private/blog',
      '/private/settings',
    ])
    expect(PRIVATE_NAV.map((item) => item.title)).toEqual([
      'Resumen',
      'Cuentas',
      'Deudas',
      'Gastos fijos',
      'Metas de ahorro',
      'Categorías',
      'Blog',
      'Configuración',
    ])
    expect(PRIVATE_NAV.every((item) => item.breadcrumb === item.title)).toBe(
      true,
    )
  })

  it('exposes four quick-access links for mobile', () => {
    expect(QUICK_LINKS).toHaveLength(4)
    expect(QUICK_LINKS.map((item) => [item.href, item.title])).toEqual([
      ['/private/profile', 'Resumen'],
      ['/private/accounts', 'Cuentas'],
      ['/private/debts', 'Deudas'],
      ['/private/saving-goals', 'Metas'],
    ])
  })

  it('resolves breadcrumb sections from the pathname', () => {
    expect(getSectionFromPath('/private/debts').breadcrumb).toBe('Deudas')
    expect(getSectionFromPath('/private/fixed-expenses').breadcrumb).toBe(
      'Gastos fijos',
    )
    expect(getSectionFromPath('/private/settings').breadcrumb).toBe(
      'Configuración',
    )
    expect(getSectionFromPath('/private/profile').breadcrumb).toBe('Resumen')
    expect(getSectionFromPath('/private/notifications').breadcrumb).toBe(
      'Notificaciones',
    )
    expect(getSectionFromPath('/private/notifications').title).toBe(
      'Notificaciones',
    )
    expect(getSectionFromPath('/private/review').breadcrumb).toBe('Por revisar')
    expect(getSectionFromPath('/private/review').title).toBe('Por revisar')
    expect(getSectionFromPath('/private/news').breadcrumb).toBe('Novedades')
    expect(getSectionFromPath('/private/news').title).toBe('Novedades')
  })

  it('does not activate sidebar items on notifications, review, or news', () => {
    for (const item of PRIVATE_NAV) {
      expect(isNavActive('/private/notifications', item.href)).toBe(false)
      expect(isNavActive('/private/review', item.href)).toBe(false)
      expect(isNavActive('/private/news', item.href)).toBe(false)
    }
  })

  it('marks the active nav item for the current path', () => {
    expect(isNavActive('/private/accounts', '/private/accounts')).toBe(true)
    expect(isNavActive('/private/accounts', '/private/debts')).toBe(false)
    expect(isNavActive('/private/profile', '/private/profile')).toBe(true)
  })

  it('formats the live currency chip label', () => {
    expect(CURRENCY_LABELS.COP).toBe('Peso colombiano')
    expect(formatCurrencyDisplay('COP')).toBe('COP · Peso colombiano')
  })
})
