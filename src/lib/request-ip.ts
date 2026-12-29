/**
 * Client IP as set by Vercel / reverse proxies.
 * Prefer x-real-ip (single client hop) before X-Forwarded-For.
 */
export function getClientIp(request: Request): string {
  const realIp = request.headers.get('x-real-ip')?.trim()
  if (realIp) return realIp.slice(0, 128)
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim()
    if (first) return first.slice(0, 128)
  }
  return 'unknown'
}
