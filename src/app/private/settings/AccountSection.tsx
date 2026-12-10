'use client'

import { signOut, useSession } from 'next-auth/react'
import Image from 'next/image'

export default function AccountSection() {
  const { data: session } = useSession()
  const avatar = session?.user?.image

  return (
    <section className="rounded-xl bg-[#191919] p-6 shadow-lg">
      <h2 className="text-lg font-semibold text-purple-500">Cuenta</h2>
      <p className="mt-1 text-sm text-gray-400">Entras con Google. El nombre es el que usa la app.</p>
      <div className="mt-5 flex items-center gap-4">
        {avatar ? (
          <Image src={avatar} alt="" width={56} height={56} className="h-14 w-14 rounded-full border-2 border-[var(--palette)]" />
        ) : (
          <div className="h-14 w-14 rounded-full bg-zinc-800" />
        )}
        <div>
          <p className="text-lg font-medium text-white">{session?.user?.name || 'Sin nombre'}</p>
          <p className="text-sm text-gray-400">{session?.user?.email}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => signOut({ callbackUrl: '/' })}
        className="mt-5 rounded-md border border-zinc-600 px-4 py-2 text-sm text-gray-200 hover:border-purple-500"
      >
        Cerrar sesión
      </button>
    </section>
  )
}
