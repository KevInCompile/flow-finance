'use client'

import Image from 'next/image'
import AIIcon from '@/app/icons/AI-Icon'
import GhostMascot from '../GhostMascot/GhostMascot'

const today = [
  {
    title: 'Gastos e ingresos con fecha',
    text: 'El día queda en hoy y lo puedes cambiar. El movimiento aparece en el mes que corresponde.',
  },
  {
    title: 'Cuentas y cambios',
    text: 'Varias cuentas, el saldo de cada una y un traslado de una a otra.',
  },
  {
    title: 'Deudas y metas',
    text: 'Registra lo que debes y lo que estás apartando, con el avance a la vista.',
  },
  {
    title: 'Tu propia IA',
    text: 'Pegas la clave del modelo que quieras. Pide un consejo del mes o anota un gasto en una frase.',
  },
]

const next = [
  {
    label: 'Primero',
    title: 'App móvil',
    text: 'Anotar un gasto en el momento, ver el mes y recibir el aviso cuando se acerque un pago. iOS y Android.',
  },
  {
    label: 'Después',
    title: 'Plan de deudas',
    text: 'Con los intereses que ya registras: cuál pagar primero y cuánto baja el costo.',
  },
  {
    label: 'Después',
    title: 'Ritmo de ahorro',
    text: 'Cuánto apartar al mes para llegar a la meta en la fecha que te pongas.',
  },
  {
    label: 'Después',
    title: 'Gastos que se repiten',
    text: 'Suscripciones y pagos fijos detectados en tu propio historial.',
  },
]

export default function Landing() {
  return (
    <main className="relative w-full">
      <section className="relative px-6 pb-16 pt-16 md:px-16 md:pt-24">
        <div className="relative max-w-3xl">
          <div className="flex items-center gap-3">
            <GhostMascot className="h-20" />
            <p className="text-sm font-medium tracking-[0.18em] text-palette">GHOST FINANCE</p>
          </div>
          <h1 className="mt-4 max-w-2xl text-5xl font-bold leading-[0.95] md:text-7xl">
            <span className="bg-gradient">El dinero, en el día que lo gastas.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-white/70 md:text-xl">
            Cuentas, gastos, deudas y metas en un solo lugar. El consejo lo da la inteligencia artificial que tú elijas.
          </p>
          <div className="mt-6 flex flex-wrap gap-2 text-sm">
            <span className="rounded-full border border-white/15 px-3 py-1 text-white/70">Disponible en la web</span>
            <span className="inline-flex items-center gap-1 rounded-full border border-purple-400/40 px-3 py-1 text-purple-300">
              <AIIcon /> App móvil en camino
            </span>
          </div>
        </div>
        <Image
          src="/preview/preview.png"
          alt="Resumen de Ghost Finance"
          width={1100}
          height={640}
          className="relative z-10 mt-12 w-full max-w-5xl rounded-2xl border border-white/10"
          unoptimized
          priority
        />
      </section>

      <section id="hoy" className="px-6 py-8 md:px-16">
        <p className="text-sm tracking-[0.14em] text-palette">Hoy en la web</p>
        <h2 className="mt-2 max-w-xl text-3xl font-semibold text-purple-400">Lo que ya puedes usar</h2>
        <div className="mt-8 grid gap-3 md:grid-cols-2">
          {today.map((item) => (
            <article key={item.title} className="rounded-2xl border border-white/10 bg-[#191919] p-5">
              <h3 className="text-lg text-palette">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-white/70">{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="camino" className="px-6 py-12 md:px-16">
        <div className="grid items-center gap-8 rounded-3xl border border-purple-500/30 bg-[#161616] p-6 md:grid-cols-[1.1fr_0.9fr] md:p-10">
          <div>
            <p className="text-sm tracking-[0.14em] text-purple-300">En camino</p>
            <h2 className="mt-2 text-3xl font-semibold text-white">La misma cuenta, en el bolsillo.</h2>
            <p className="mt-3 max-w-lg text-white/70">
              La primera versión móvil sirve para anotar el gasto cuando ocurre y mirar el mes sin sentarte al computador. El aviso de un pago que se acerca llega en el teléfono.
            </p>
          </div>
          <div className="mx-auto w-full max-w-[240px] rounded-[2rem] border border-white/15 bg-black p-3 shadow-2xl">
            <div className="overflow-hidden rounded-[1.4rem] border border-white/10">
              <Image
                src="/preview/preview.png"
                alt="Vista previa de la app móvil"
                width={400}
                height={700}
                className="h-80 w-full object-cover object-left-top"
                unoptimized
              />
            </div>
            <p className="py-3 text-center text-xs text-white/50">iOS y Android · próximamente</p>
          </div>
        </div>

        <ol className="mt-6 grid gap-3 md:grid-cols-2">
          {next.map((item) => (
            <li key={item.title} className="flex flex-col items-start rounded-2xl bg-[#191919] p-5">
              <p className="text-xs tracking-wide text-palette">{item.label}</p>
              <h3 className="mt-2 text-lg text-white">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-white/65">{item.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  )
}
