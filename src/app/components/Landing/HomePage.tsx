'use client'

import Image from 'next/image'
import Link from 'next/link'
import { signIn, useSession } from 'next-auth/react'
import Head from '@/app/components/Head/Head'
import GridBento from '@/app/components/GridBento/GridBento'
import GoogleIcon from '@/app/icons/GoogleIcon'

export default function HomePage() {
  const { data: session } = useSession()

  return (
    <>
      <Head />
      <main className="w-full animate-fade-in">
        <section className="relative mx-auto flex max-w-5xl flex-col items-center px-6 pb-16 pt-16 text-center sm:px-10 sm:pt-20 lg:pt-24">
          <div className="mb-6 inline-flex items-center rounded-[8px] border border-[#c58bff] bg-[#281e2e] px-3 py-1.5">
            <span className="bg-gradient-to-r from-[#c58bff] via-[#f5a5cf] to-[#a2baff] bg-clip-text text-sm font-medium text-transparent">
              Beta AI ✨
            </span>
          </div>

          <h1 className="bg-gradient-to-r from-[#dcac0a] via-[#e1a881] to-[#a855f7] bg-clip-text text-[44px] font-bold leading-tight tracking-tight text-transparent lg:text-[100px]">
            Ghost Finance
          </h1>
          <p className="sr-only">
            Control de finanzas personales, gastos, ingresos, deudas, cuentas y
            metas de ahorro con sincronización de Gmail.
          </p>

          <p className="mt-5 max-w-2xl text-base text-muted-foreground sm:text-lg">
            Controla tus finanzas personales en un solo panel: gastos, ingresos,
            deudas, cuentas y metas de ahorro. Entiende tu dinero con claridad y
            sincroniza movimientos desde Gmail.
          </p>

          {session ? (
            <Link
              href="/private/profile"
              className="mt-8 inline-flex h-[48px] items-center justify-center rounded-[8px] bg-primary px-6 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Ir al panel de Ghost Finance
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => signIn('google')}
              className="mt-8 inline-flex h-[48px] items-center justify-center gap-2 rounded-[8px] bg-primary px-6 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <GoogleIcon className="h-5 w-5" aria-hidden="true" />
              Iniciar sesión con Google
            </button>
          )}

          <div className="mt-12 w-full max-w-4xl overflow-hidden rounded-[12px] border border-[#343034] bg-[#191919]">
            <div className="flex items-center gap-2 border-b border-[#343034] px-4 py-3">
              <span className="h-2.5 w-2.5 rounded-full bg-[#343034]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#343034]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#343034]" />
              <span className="ml-3 truncate text-xs text-caption-foreground">
                app.ghostfinance.local
              </span>
            </div>
            <Image
              src="/preview/preview.png"
              alt="Vista previa del panel de Ghost Finance con resumen de gastos, ingresos y deudas"
              width={1200}
              height={720}
              className="h-auto w-full"
              unoptimized
              priority
            />
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 pb-20 text-center sm:px-10">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-caption-foreground">
            ¿Cómo funciona?
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground">
            Un gestor de finanzas personales, múltiples funciones
          </h2>
          <GridBento />
        </section>

        <footer className="border-t border-[#2d2a2e] bg-[#131313] px-6 py-8 text-center sm:px-10">
          <p className="text-sm text-muted-foreground">
            Ghost Finance — control de finanzas personales para Colombia y
            Latinoamérica
          </p>
        </footer>
      </main>
    </>
  )
}
