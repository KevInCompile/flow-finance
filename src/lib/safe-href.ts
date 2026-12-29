const HREF_MAX = 500
const SAFE_INTERNAL_HREF_RE = /^\/private\/[a-zA-Z0-9/_-]*(\?[a-zA-Z0-9_=&%.-]*)?$/

/** Strict internal href whitelist: only `/private/...` paths (no open redirects). */
export function isSafeInternalHref(href: string): boolean {
  if (href.length === 0 || href.length > HREF_MAX) return false
  if (/[\x00-\x1f\x7f]/.test(href)) return false
  if (/%2e|%2f|%5c/i.test(href)) return false
  if (!SAFE_INTERNAL_HREF_RE.test(href)) return false
  if (href.includes('//') || href.includes('..')) return false
  return true
}
