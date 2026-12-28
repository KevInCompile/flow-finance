import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_SITE_URL,
  getSiteUrl,
  safeJsonLd,
  SITE_NAME,
} from './seo'
import robots from '@/app/robots'
import sitemap from '@/app/sitemap'

describe('getSiteUrl', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('falls back to the production default when env is empty', () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', '')
    vi.stubEnv('APP_URL', '')
    expect(getSiteUrl({ ...process.env, NEXT_PUBLIC_APP_URL: '', APP_URL: '' })).toBe(
      DEFAULT_SITE_URL,
    )
  })

  it('prefers NEXT_PUBLIC_APP_URL over APP_URL', () => {
    expect(
      getSiteUrl({
        NEXT_PUBLIC_APP_URL: 'https://preview.example.com/',
        APP_URL: 'https://ignored.example.com',
      }),
    ).toBe('https://preview.example.com')
  })

  it('uses APP_URL when NEXT_PUBLIC_APP_URL is missing', () => {
    expect(
      getSiteUrl({
        APP_URL: 'https://app.example.com/',
      }),
    ).toBe('https://app.example.com')
  })

  it('strips a trailing slash and keeps a path segment', () => {
    expect(getSiteUrl({ NEXT_PUBLIC_APP_URL: 'https://example.com/app/' })).toBe(
      'https://example.com/app',
    )
  })

  it('rejects non-http(s) protocols and invalid URLs', () => {
    expect(getSiteUrl({ NEXT_PUBLIC_APP_URL: 'ftp://files.example.com' })).toBe(
      DEFAULT_SITE_URL,
    )
    expect(getSiteUrl({ NEXT_PUBLIC_APP_URL: 'not-a-url' })).toBe(DEFAULT_SITE_URL)
  })
})

describe('safeJsonLd', () => {
  it('escapes < to avoid script breakouts', () => {
    expect(safeJsonLd({ name: '</script>' })).toContain('\\u003c/script>')
    expect(safeJsonLd({ name: SITE_NAME })).toContain(SITE_NAME)
  })
})

describe('robots()', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('allows the public site and blocks private, api and forbbiden', () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://flow-finance-pink.vercel.app')
    const result = robots()
    const rules = Array.isArray(result.rules) ? result.rules[0] : result.rules

    expect(rules?.userAgent).toBe('*')
    expect(rules?.allow).toBe('/')
    expect(rules?.disallow).toEqual(['/private/', '/api/', '/forbbiden'])
    expect(result.sitemap).toBe(
      'https://flow-finance-pink.vercel.app/sitemap.xml',
    )
  })
})

describe('sitemap()', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('lists only public indexable routes', () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://flow-finance-pink.vercel.app')
    const entries = sitemap()
    const urls = entries.map((entry) => entry.url)

    expect(urls).toEqual(['https://flow-finance-pink.vercel.app'])
    expect(urls.some((url) => url.includes('/private'))).toBe(false)
    expect(urls.some((url) => url.includes('/api'))).toBe(false)
    expect(urls.some((url) => url.includes('/forbbiden'))).toBe(false)
  })
})
