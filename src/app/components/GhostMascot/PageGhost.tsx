'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import GhostMascot from './GhostMascot'
import { useBoot } from '../BootScreen/BootScreen'

export default function PageGhost() {
  const pathname = usePathname()
  const { covered } = useBoot()
  const first = useRef(true)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (covered) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    setVisible(true)
    const hide = window.setTimeout(() => setVisible(false), 950)
    return () => window.clearTimeout(hide)
  }, [pathname])

  if (!visible) return null

  return (
    <div className="page-ghost" aria-hidden>
      <GhostMascot motion="pass" />
    </div>
  )
}
