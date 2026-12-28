'use client'

import { signOut, useSession } from 'next-auth/react'
import Image from 'next/image'
import { LogOut } from 'lucide-react'

export default function AccountSection() {
  const { data: session } = useSession()
  const avatar = session?.user?.image

  return (
    <section className="rounded-[12px] border border-[#343034] bg-[#191919] p-6">
      <h2 className="text-[18px] font-semibold text-[#c994ff]">Cuenta</h2>
      <p className="mt-1 text-sm text-[#b7b0bc]">
        Entras con Google. El nombre es el que usa la app.
      </p>
      <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          {avatar ? (
            <Image
              src={avatar}
              alt=""
              width={56}
              height={56}
              className="h-14 w-14 shrink-0 rounded-full border-2 border-[#343034]"
            />
          ) : (
            <div className="h-14 w-14 shrink-0 rounded-full bg-[#242424]" />
          )}
          <div className="min-w-0">
            <p className="truncate text-lg font-medium text-[#f5f2f6]">
              {session?.user?.name || 'Sin nombre'}
            </p>
            <p className="truncate text-sm text-[#b7b0bc]">{session?.user?.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: '/' })}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-[8px] bg-[#382527] px-4 text-sm font-medium text-[#f87171] transition-colors hover:bg-[#4a3032] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Cerrar sesión
        </button>
      </div>
    </section>
  )
}
