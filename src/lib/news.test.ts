import { describe, expect, it } from 'vitest'
import { isSafeInternalHref } from './safe-href'
import {
  NEWS_BASICS,
  NEWS_ITEMS,
  compareSemver,
  formatNewsDate,
  getFeaturedNews,
  getLatestNewsVersion,
  getNewsHistory,
  getSortedNews,
  hasUnreadNews,
  isMajorOrMinorNewer,
  parseSemver,
  sortNewsItems,
} from './news'

describe('semver helpers', () => {
  it('parses valid versions', () => {
    expect(parseSemver('1.10.0')).toEqual({ major: 1, minor: 10, patch: 0 })
    expect(parseSemver('1.9.0')).toEqual({ major: 1, minor: 9, patch: 0 })
    expect(parseSemver('bad')).toBeNull()
  })

  it('compares 1.9.0 below 1.10.0', () => {
    expect(compareSemver('1.10.0', '1.9.0')).toBeGreaterThan(0)
    expect(compareSemver('1.9.0', '1.10.0')).toBeLessThan(0)
    expect(compareSemver('1.16.0', '1.16.0')).toBe(0)
  })

  it('treats only major/minor bumps as unread-worthy', () => {
    expect(isMajorOrMinorNewer('1.17.0', '1.16.0')).toBe(true)
    expect(isMajorOrMinorNewer('2.0.0', '1.99.9')).toBe(true)
    expect(isMajorOrMinorNewer('1.16.1', '1.16.0')).toBe(false)
    expect(isMajorOrMinorNewer('1.16.0', '1.16.0')).toBe(false)
    expect(isMajorOrMinorNewer('1.15.0', '1.16.0')).toBe(false)
  })
})

describe('unread news rule', () => {
  it('shows unread when never seen or major/minor is newer', () => {
    expect(hasUnreadNews(null, '1.16.0')).toBe(true)
    expect(hasUnreadNews('', '1.16.0')).toBe(true)
    expect(hasUnreadNews('1.15.0', '1.16.0')).toBe(true)
    expect(hasUnreadNews('1.16.0', '1.16.0')).toBe(false)
    expect(hasUnreadNews('1.16.0', '1.16.2')).toBe(false)
    expect(hasUnreadNews('1.16.0', null)).toBe(false)
  })
})

describe('news catalog', () => {
  it('sorts by semver descending and puts null versions last', () => {
    const sorted = sortNewsItems([
      {
        id: 'a',
        version: '1.9.0',
        date: '2026-01-01',
        kind: 'feature',
        title: 'a',
        body: 'a',
        where: 'x',
        href: '/private/profile',
      },
      {
        id: 'b',
        version: null,
        date: '2026-12-24',
        kind: 'feature',
        title: 'b',
        body: 'b',
        where: 'x',
        href: '/private/settings',
      },
      {
        id: 'c',
        version: '1.10.0',
        date: '2026-01-02',
        kind: 'feature',
        title: 'c',
        body: 'c',
        where: 'x',
        href: '/private/notifications',
      },
    ])
    expect(sorted.map((item) => item.id)).toEqual(['c', 'a', 'b'])
  })

  it('exposes featured 1.19.0 shared shortcut and history without a news-page entry', () => {
    const featured = getFeaturedNews()
    expect(featured?.version).toBe('1.19.0')
    expect(featured?.id).toBe('shared-iphone-shortcut')
    expect(featured?.href).toBe('/private/settings')
    expect(getLatestNewsVersion()).toBe('1.19.0')
    expect(getNewsHistory()).toHaveLength(NEWS_ITEMS.length - 1)
    expect(getSortedNews().some((item) => /novedades/i.test(item.title))).toBe(
      false,
    )
  })

  it('keeps every news and basics href on the internal whitelist', () => {
    for (const item of [...NEWS_ITEMS, ...NEWS_BASICS]) {
      expect(isSafeInternalHref(item.href)).toBe(true)
    }
  })

  it('formats Spanish short dates', () => {
    expect(formatNewsDate('2026-12-28')).toBe('28 dic 2026')
    expect(formatNewsDate('2026-12-29')).toBe('29 dic 2026')
    expect(formatNewsDate('2026-12-24')).toBe('24 dic 2026')
  })
})
