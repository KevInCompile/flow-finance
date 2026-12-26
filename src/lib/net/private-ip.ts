import { isIP } from 'net'

/**
 * Returns true when `ip` is loopback, private, link-local, multicast,
 * unspecified, ULA IPv6, CGNAT, NAT64, 6to4, deprecated site-local,
 * or an IPv4-mapped IPv6 form of a blocked IPv4.
 */
export function isBlockedIpAddress(ip: string): boolean {
  const normalized = ip.trim().toLowerCase()
  const version = isIP(normalized)
  if (version === 4) return isBlockedIpv4(normalized)
  if (version === 6) return isBlockedIpv6(normalized)
  return true
}

function isBlockedIpv4(ip: string): boolean {
  const parts = ip.split('.').map((part) => Number(part))
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) {
    return true
  }
  const [a, b] = parts

  // 0.0.0.0/8
  if (a === 0) return true
  // 10.0.0.0/8
  if (a === 10) return true
  // 100.64.0.0/10 CGNAT (RFC 6598)
  if (a === 100 && b >= 64 && b <= 127) return true
  // 127.0.0.0/8
  if (a === 127) return true
  // 169.254.0.0/16 link-local
  if (a === 169 && b === 254) return true
  // 172.16.0.0/12
  if (a === 172 && b >= 16 && b <= 31) return true
  // 192.168.0.0/16
  if (a === 192 && b === 168) return true
  // 224.0.0.0/4 multicast and above (including 240+/experimental)
  if (a >= 224) return true

  return false
}

function isBlockedIpv6(ip: string): boolean {
  // IPv4-mapped IPv6 (::ffff:x.x.x.x or ::ffff:hhhh:hhhh)
  const mapped = parseIpv4Mapped(ip)
  if (mapped) return isBlockedIpv4(mapped)

  const expanded = expandIpv6(ip)
  if (!expanded) return true

  // :: (unspecified)
  if (expanded === '0000:0000:0000:0000:0000:0000:0000:0000') return true
  // ::1 (loopback)
  if (expanded === '0000:0000:0000:0000:0000:0000:0000:0001') return true

  const first = parseInt(expanded.slice(0, 4), 16)
  const second = parseInt(expanded.slice(5, 9), 16)

  // 64:ff9b::/96 NAT64
  if (first === 0x0064 && second === 0xff9b) return true
  // 2002::/16 6to4
  if (first === 0x2002) return true
  // fc00::/7 unique local
  if ((first & 0xfe00) === 0xfc00) return true
  // fe80::/10 link-local
  if ((first & 0xffc0) === 0xfe80) return true
  // fec0::/10 deprecated site-local
  if ((first & 0xffc0) === 0xfec0) return true
  // ff00::/8 multicast
  if ((first & 0xff00) === 0xff00) return true

  return false
}

function parseIpv4Mapped(ip: string): string | null {
  const dotted = ip.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i)
  if (dotted) return dotted[1]

  const hex = ip.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i)
  if (!hex) return null
  const hi = parseInt(hex[1], 16)
  const lo = parseInt(hex[2], 16)
  return `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`
}

function expandIpv6(ip: string): string | null {
  if (ip.includes('.')) return null
  const halves = ip.split('::')
  if (halves.length > 2) return null

  const left = halves[0] ? halves[0].split(':') : []
  const right = halves.length === 2 && halves[1] ? halves[1].split(':') : []
  if (halves.length === 1) {
    if (left.length !== 8) return null
  } else {
    const missing = 8 - (left.length + right.length)
    if (missing < 0) return null
    const fill = Array.from({ length: missing }, () => '0')
    const full = [...left, ...fill, ...right]
    return full.map((part) => part.padStart(4, '0').toLowerCase()).join(':')
  }

  return left.map((part) => part.padStart(4, '0').toLowerCase()).join(':')
}
