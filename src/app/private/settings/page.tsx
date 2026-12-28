'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import AccountSection from './AccountSection'
import AiSection from './AiSection'
import GmailSection from './GmailSection'
import MoneySection from './MoneySection'

export default function SettingsPage() {
  const { status } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/')
  }, [status, router])

  return (
    <section className="mx-auto flex max-w-3xl flex-col gap-4 px-4 pb-16 sm:px-5">
      <header className="mb-2 min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Configuración</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Cuenta, dinero, inteligencia artificial y Gmail.
        </p>
      </header>
      {status === 'authenticated' ? (
        <>
          <AccountSection />
          <MoneySection />
          <AiSection />
          <GmailSection />
        </>
      ) : (
        <div className="h-64 animate-pulse rounded-[12px] border border-border bg-card" />
      )}
    </section>
  )
}
