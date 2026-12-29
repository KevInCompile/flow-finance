/**
 * Convert HTML email bodies to plain text for bank parsers.
 * Style/script/comment removal is linear (indexOf); tag regexes use [^<>].
 */

function stripBlocks(html: string, open: string, close: string): string {
  const lower = html.toLowerCase()
  const openL = open.toLowerCase()
  const closeL = close.toLowerCase()
  let out = ''
  let i = 0
  while (i < html.length) {
    const start = lower.indexOf(openL, i)
    if (start === -1) {
      out += html.slice(i)
      break
    }
    out += html.slice(i, start)
    const end = lower.indexOf(closeL, start + openL.length)
    if (end === -1) break
    i = end + closeL.length
  }
  return out
}

function decodeCodePoint(code: number): string {
  if (!Number.isFinite(code) || code < 0 || code > 0x10ffff) return ''
  if (code >= 0xd800 && code <= 0xdfff) return ''
  return String.fromCodePoint(code)
}

function stripControlChars(text: string): string {
  let out = ''
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i)
    if (code === 9 || code === 10 || code === 13) {
      out += text[i]
      continue
    }
    if (code < 32 || code === 127) continue
    out += text[i]
  }
  return out
}

export function htmlToPlainText(html: string) {
  let text = String(html || '')
  text = stripBlocks(text, '<style', '</style>')
  text = stripBlocks(text, '<script', '</script>')
  text = stripBlocks(text, '<!--', '-->')

  text = text
    .replace(/<br\s{0,10}\/?>/gi, '\n')
    .replace(/<\/(?:p|div|tr|li|h[1-6])>/gi, '\n')
    .replace(/<(?:p|div|tr|li|h[1-6])\b[^<>]{0,200}>/gi, '\n')
    .replace(/<[^<>]+>/g, ' ')

  text = text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&#(\d{1,7});/g, (_, n) => decodeCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]{1,6});/gi, (_, hex) => decodeCodePoint(Number.parseInt(hex, 16)))

  text = stripControlChars(text)
  text = text
    .replace(/\r\n/g, '\n')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

  return text
}

export const stripHtml = htmlToPlainText
