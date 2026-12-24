'use client'

import Head from '@/app/components/Head/Head'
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
    <>
      <Head />
      <section className="mx-auto flex max-w-3xl flex-col gap-4 px-5 pb-16">
        <div className="mb-2 text-center">
          <h1 className="text-2xl font-medium text-purple-500">Configuración</h1>
          <p className="mt-2 text-sm text-gray-400">Cuenta, dinero, Gmail e inteligencia artificial.</p>
        </div>
        {status === 'authenticated' ? (
          <>
            <AccountSection />
            <MoneySection />
            <GmailSection />
            <AiSection />
          </>
        ) : (
          <div className="h-64 animate-pulse rounded-xl bg-[#191919]" />
        )}
      </section>
    </>
  )
}
