/**
 * Decode Gmail API message bodies (base64url) into text/html parts.
 * Prefer text/plain when present; otherwise return raw HTML for the parser to strip.
 */

export type GmailMessagePart = {
  mimeType?: string
  filename?: string
  body?: { data?: string }
  parts?: GmailMessagePart[]
}

export type GmailMessageLike = {
  id?: string
  internalDate?: string
  payload?: {
    headers?: { name: string; value: string }[]
    mimeType?: string
    body?: { data?: string }
    parts?: GmailMessagePart[]
  }
}

export function decodeBase64Url(data: string) {
  const normalized = data.replace(/-/g, '+').replace(/_/g, '/')
  return Buffer.from(normalized, 'base64').toString('utf8')
}

function collectBodies(
  part: GmailMessagePart | undefined,
  bags: { text: string[]; html: string[] },
) {
  if (!part) return
  if (part.body?.data) {
    const decoded = decodeBase64Url(part.body.data)
    if ((part.mimeType || '').includes('text/html')) bags.html.push(decoded)
    else bags.text.push(decoded)
  }
  for (const child of part.parts || []) collectBodies(child, bags)
}

/** Same extraction path used by Gmail sync: plain text first, else raw HTML. */
export function extractMessageBody(message: GmailMessageLike) {
  const bags = { text: [] as string[], html: [] as string[] }
  collectBodies(message.payload, bags)
  if (bags.text.length) return bags.text.join('\n')
  if (bags.html.length) return bags.html.join('\n')
  return ''
}

/** Build a Gmail-like message with a single HTML body (for fixtures / tests). */
export function gmailMessageFromHtml(html: string, extras: { id?: string; internalDate?: string } = {}) {
  return {
    id: extras.id ?? 'fixture',
    internalDate: extras.internalDate,
    payload: {
      mimeType: 'text/html',
      body: {
        data: Buffer.from(html, 'utf8')
          .toString('base64')
          .replace(/\+/g, '-')
          .replace(/\//g, '_')
          .replace(/=+$/, ''),
      },
    },
  } satisfies GmailMessageLike
}
