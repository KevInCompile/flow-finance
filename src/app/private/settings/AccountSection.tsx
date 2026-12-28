'use client'

import { signOut, useSession } from 'next-auth/react'
import Image from 'next/image'

export default function AccountSection() {
  const { data: session } = useSession()
  const avatar = session?.user?.image

  return (
    <section className="rounded-[12px] border border-border bg-card p-6">
      <h2 className="text-lg font-semibold text-foreground">Cuenta</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Entras con Google. El nombre es el que usa la app.
      </p>
      <div className="mt-5 flex min-w-0 items-center gap-4">
        {avatar ? (
          <Image
            src={avatar}
            alt=""
            width={56}
            height={56}
            className="h-14 w-14 shrink-0 rounded-full border-2 border-border"
          />
        ) : (
          <div className="h-14 w-14 shrink-0 rounded-full bg-secondary" />
        )}
        <div className="min-w-0">
          <p className="truncate text-lg font-medium text-foreground">
            {session?.user?.name || 'Sin nombre'}
          </p>
          <p className="truncate text-sm text-muted-foreground">{session?.user?.email}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => signOut({ callbackUrl: '/' })}
        className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-md border border-border px-4 text-sm font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
      >
        Cerrar sesión
      </button>
    </section>
  )
}
