'use client'

import Link from 'next/link'
import { signIn, useSession } from 'next-auth/react'
import IconBox from './IconBox'

const CTA_CLASS =
  'inline-flex min-h-[48px] items-center justify-center gap-[9px] rounded-container bg-[#803cd2] px-4 text-sm font-bold text-white transition-colors hover:bg-[#8b47dd] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'

export default function HeroCta() {
  const { data: session } = useSession()

  if (session) {
    return (
      <Link href="/private/profile" className={CTA_CLASS}>
        Ir al panel de Ghost Finance
      </Link>
    )
  }

  return (
    <button type="button" onClick={() => signIn('google')} className={CTA_CLASS}>
      <IconBox
        icon="google"
        size={19}
        className="h-[27px] w-[27px] rounded-[6px] bg-surface-shell"
      />
      Iniciar sesión con Google
    </button>
  )
}
