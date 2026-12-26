import { describe, expect, it } from 'vitest'
import { isBlockedIpAddress } from './private-ip'

describe('isBlockedIpAddress', () => {
  it('blocks private, loopback, link-local, CGNAT and multicast IPv4', () => {
    expect(isBlockedIpAddress('127.0.0.1')).toBe(true)
    expect(isBlockedIpAddress('10.1.2.3')).toBe(true)
    expect(isBlockedIpAddress('192.168.1.10')).toBe(true)
    expect(isBlockedIpAddress('172.16.0.1')).toBe(true)
    expect(isBlockedIpAddress('169.254.1.1')).toBe(true)
    expect(isBlockedIpAddress('100.64.0.1')).toBe(true)
    expect(isBlockedIpAddress('100.127.255.255')).toBe(true)
    expect(isBlockedIpAddress('0.0.0.0')).toBe(true)
    expect(isBlockedIpAddress('224.0.0.1')).toBe(true)
  })

  it('allows IPv4 just outside CGNAT', () => {
    expect(isBlockedIpAddress('100.63.255.255')).toBe(false)
    expect(isBlockedIpAddress('100.128.0.1')).toBe(false)
  })

  it('allows public IPv4', () => {
    expect(isBlockedIpAddress('8.8.8.8')).toBe(false)
    expect(isBlockedIpAddress('1.1.1.1')).toBe(false)
  })

  it('blocks unspecified, loopback, ULA, link-local, site-local, NAT64, 6to4 and multicast IPv6', () => {
    expect(isBlockedIpAddress('::')).toBe(true)
    expect(isBlockedIpAddress('::1')).toBe(true)
    expect(isBlockedIpAddress('fc00::1')).toBe(true)
    expect(isBlockedIpAddress('fd12:3456:789a::1')).toBe(true)
    expect(isBlockedIpAddress('fe80::1')).toBe(true)
    expect(isBlockedIpAddress('fec0::1')).toBe(true)
    expect(isBlockedIpAddress('64:ff9b::1')).toBe(true)
    expect(isBlockedIpAddress('2002:c000:0201::')).toBe(true)
    expect(isBlockedIpAddress('ff02::1')).toBe(true)
  })

  it('blocks IPv4-mapped IPv6 private addresses', () => {
    expect(isBlockedIpAddress('::ffff:127.0.0.1')).toBe(true)
    expect(isBlockedIpAddress('::ffff:10.0.0.1')).toBe(true)
    expect(isBlockedIpAddress('::ffff:c0a8:0001')).toBe(true)
  })

  it('allows public IPv6', () => {
    expect(isBlockedIpAddress('2001:4860:4860::8888')).toBe(false)
  })
})
