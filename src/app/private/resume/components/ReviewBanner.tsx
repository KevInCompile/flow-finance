'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

export default function ReviewBanner() {
  const [count, setCount] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const response = await fetch('/api/pending-movements?countOnly=1')
        const data = await response.json().catch(() => null)
        if (!response.ok || cancelled) return
        const next = Number(data?.count ?? 0)
        setCount(Number.isFinite(next) ? next : 0)
      } catch {
        if (!cancelled) setCount(null)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [])

  if (count == null || count <= 0) return null

  const label =
    count === 1
      ? 'Tienes 1 movimiento por revisar'
      : `Tienes ${count} movimientos por revisar`

  return (
    <Link
      href="/private/review"
      className="flex min-h-[44px] items-center justify-between gap-3 rounded-[12px] border border-[#60417d] bg-[#2b2037] px-4 py-3 outline-none transition-colors hover:bg-[#342644] focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="text-[14px] font-medium text-[#f5f2f6]">{label}</span>
      <span className="shrink-0 text-[13px] font-semibold text-[#d9b2ff]">Revisar</span>
    </Link>
  )
}
