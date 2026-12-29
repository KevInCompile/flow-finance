'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import AccountSection from './AccountSection'
import AiSection from './AiSection'
import GmailSection from './GmailSection'
import MoneySection from './MoneySection'
import ShortcutSection from './ShortcutSection'
import PageHeader from '@/app/components/PrivateLayout/PageHeader'

export default function SettingsPage() {
  const { status } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/')
  }, [status, router])

  return (
    <section className="mb-8 flex max-w-[820px] flex-col gap-4">
      <PageHeader
        title="Configuración"
        subtitle="Administra tu perfil y tus preferencias financieras."
      />
      {status === 'authenticated' ? (
        <>
          <AccountSection />
          <MoneySection />
          <AiSection />
          <GmailSection />
          <ShortcutSection />
        </>
      ) : (
        <div className="h-64 animate-pulse rounded-[12px] border border-[#343034] bg-[#191919]" />
      )}
    </section>
  )
}
