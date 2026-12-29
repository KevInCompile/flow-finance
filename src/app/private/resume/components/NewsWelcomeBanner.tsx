'use client'

import Link from 'next/link'
import { Gift } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  NEWS_SEEN_EVENT,
  NEWS_WELCOME_DISMISSED_KEY,
} from '@/lib/news'

function dismissWelcome() {
  try {
    localStorage.setItem(NEWS_WELCOME_DISMISSED_KEY, '1')
    window.dispatchEvent(new Event(NEWS_SEEN_EVENT))
  } catch {
    // localStorage may be unavailable
  }
}

export default function NewsWelcomeBanner() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      try {
        const dismissed = localStorage.getItem(NEWS_WELCOME_DISMISSED_KEY)
        if (dismissed) {
          if (!cancelled) setVisible(false)
          return
        }
      } catch {
        if (!cancelled) setVisible(false)
        return
      }

      try {
        const response = await fetch('/api/pending-movements?countOnly=1')
        const data = await response.json().catch(() => null)
        if (cancelled) return
        if (!response.ok) {
          setVisible(true)
          return
        }
        const count = Number(data?.count ?? 0)
        setVisible(!(Number.isFinite(count) && count > 0))
      } catch {
        if (!cancelled) setVisible(true)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [])

  if (!visible) return null

  return (
    <div className="flex flex-col gap-3 rounded-[12px] border border-[#60417d] bg-[#2b2037] p-4">
      <div className="flex items-start gap-3">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[#231531] text-[#d9b2ff]">
          <Gift size={18} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-[#f5f2f6]">
            Descubre todo lo que puedes hacer
          </h2>
          <p className="mt-1 text-[13px] leading-relaxed text-[#c4bec8]">
            Conoce las funciones de Ghost Finance, como Gastos fijos y la
            conexión con Gmail. Vuelve cuando quieras desde el ícono de regalo,
            junto a la campana.
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Link
          href="/private/news"
          onClick={() => dismissWelcome()}
          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-[8px] bg-[#dcac0a] px-4 text-[13px] font-semibold text-[#171309] outline-none transition-colors hover:bg-[#e5b81a] focus-visible:ring-2 focus-visible:ring-ring sm:flex-none"
        >
          Ver novedades
          <span aria-hidden="true">→</span>
        </Link>
        <button
          type="button"
          onClick={() => {
            dismissWelcome()
            setVisible(false)
          }}
          className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] px-4 text-[13px] font-semibold text-[#f5f2f6] outline-none transition-colors hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-ring"
        >
          Ahora no
        </button>
      </div>
    </div>
  )
}
