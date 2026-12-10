'use client'

import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { usePathname, useRouter } from 'next/navigation'
import FinanceEntrance from '../FinanceEntrance/FinanceEntrance'

const BootContext = createContext({
  covered: false,
  markProfileReady: () => {},
})

export function useBoot() {
  return useContext(BootContext)
}

export default function BootScreen({ children }: { children: React.ReactNode }) {
  const { status } = useSession()
  const pathname = usePathname()
  const router = useRouter()
  const [phase, setPhase] = useState<'play' | 'leave' | 'done'>('play')
  const [profileReady, setProfileReady] = useState(false)
  const [hold, setHold] = useState(false)

  const markProfileReady = useCallback(() => setProfileReady(true), [])

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      setPhase('done')
      return
    }
    const leave = window.setTimeout(() => setPhase('leave'), 2200)
    const done = window.setTimeout(() => setPhase('done'), 2700)
    return () => {
      window.clearTimeout(leave)
      window.clearTimeout(done)
    }
  }, [])

  useEffect(() => {
    if (status === 'authenticated' && pathname === '/') router.replace('/private/profile')
  }, [status, pathname, router])

  const onGate = pathname === '/' || pathname === '/private/profile'
  const waitingForSession = status === 'loading' && onGate
  const redirectingHome = status === 'authenticated' && pathname === '/'
  const waitingForProfile = status === 'authenticated' && pathname === '/private/profile' && !profileReady
  const intro = status === 'unauthenticated' && pathname === '/' && phase !== 'done'
  const blocking = waitingForSession || redirectingHome || waitingForProfile || intro
  const covered = blocking || hold

  useEffect(() => {
    if (blocking) {
      setHold(true)
      return
    }
    const hide = window.setTimeout(() => setHold(false), 450)
    return () => window.clearTimeout(hide)
  }, [blocking])

  return (
    <BootContext.Provider value={{ covered, markProfileReady }}>
      {children}
      {covered && (
        <FinanceEntrance leaving={!blocking || (status === 'unauthenticated' && phase === 'leave')} />
      )}
    </BootContext.Provider>
  )
}
