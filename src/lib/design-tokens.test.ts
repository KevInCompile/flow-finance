import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const cssPath = path.resolve(__dirname, '../app/globals.css')
const css = readFileSync(cssPath, 'utf8')

function parseHslChannels(raw: string): [number, number, number] {
  const parts = raw.trim().split(/\s+/)
  expect(parts).toHaveLength(3)
  const h = Number.parseFloat(parts[0])
  const s = Number.parseFloat(parts[1])
  const l = Number.parseFloat(parts[2])
  expect([h, s, l].every((n) => Number.isFinite(n))).toBe(true)
  return [h, s, l]
}

function readVar(name: string): [number, number, number] {
  const match = css.match(new RegExp(`--${name}:\\s*([^;]+);`))
  expect(match, `missing --${name}`).toBeTruthy()
  return parseHslChannels(match![1])
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const sat = s / 100
  const light = l / 100
  const c = (1 - Math.abs(2 * light - 1)) * sat
  const hp = ((h % 360) + 360) % 360 / 60
  const x = c * (1 - Math.abs((hp % 2) - 1))
  let r = 0
  let g = 0
  let b = 0
  if (hp < 1) [r, g, b] = [c, x, 0]
  else if (hp < 2) [r, g, b] = [x, c, 0]
  else if (hp < 3) [r, g, b] = [0, c, x]
  else if (hp < 4) [r, g, b] = [0, x, c]
  else if (hp < 5) [r, g, b] = [x, 0, c]
  else [r, g, b] = [c, 0, x]
  const m = light - c / 2
  return [r + m, g + m, b + m]
}

function relativeLuminance(h: number, s: number, l: number): number {
  const [r, g, b] = hslToRgb(h, s, l).map((channel) => {
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrastRatio(
  a: [number, number, number],
  b: [number, number, number],
): number {
  const l1 = relativeLuminance(...a)
  const l2 = relativeLuminance(...b)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

describe('design tokens (Bloque 1)', () => {
  it('keeps a shared dark palette for :root and .dark', () => {
    expect(css).toMatch(/:root\s*,\s*\.dark\s*\{/)
    expect(css).toMatch(/color-scheme:\s*dark/)
    const [, , backgroundL] = readVar('background')
    expect(backgroundL).toBeLessThan(20)
    expect(css).not.toMatch(/--background:\s*0\s+0%\s+100%/)
  })

  it('uses --input for .selectField borders', () => {
    expect(css).toMatch(
      /\.selectField\s*\{[^}]*border:\s*2px\s+solid\s+hsl\(var\(--input\)\);/s,
    )
  })

  it('meets WCAG AA contrast for key token pairs', () => {
    const pairs: Array<{
      fg: string
      bg: string
      min: number
      label: string
    }> = [
      { fg: 'foreground', bg: 'card', min: 4.5, label: 'text' },
      { fg: 'muted-foreground', bg: 'card', min: 4.5, label: 'muted text' },
      { fg: 'primary-foreground', bg: 'primary', min: 4.5, label: 'primary CTA' },
      { fg: 'input', bg: 'card', min: 3.0, label: 'control border' },
    ]

    for (const pair of pairs) {
      const ratio = contrastRatio(readVar(pair.fg), readVar(pair.bg))
      expect(ratio, `${pair.label} ${pair.fg}/${pair.bg}`).toBeGreaterThanOrEqual(
        pair.min,
      )
    }
  })
})
