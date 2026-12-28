import Image from 'next/image'

const primaryFeatures = [
  {
    title: 'Análisis simple',
    body: 'Visualiza tus gastos e ingresos en gráficas claras para detectar patrones sin fricción.',
    image: {
      src: '/graphic.png',
      alt: 'Gráfica de análisis de gastos e ingresos en Ghost Finance',
      width: 80,
      height: 80,
    },
  },
  {
    title: 'Variedad de divisas',
    body: 'Elige la moneda de tu país (COP y más) y mantén montos legibles en todo el panel.',
    image: {
      src: '/divisas.webp',
      alt: 'Selector de divisas para finanzas personales en Latinoamérica',
      width: 96,
      height: 40,
    },
  },
] as const

const secondaryFeatures = [
  {
    title: 'Metas de ahorro',
    body: 'Define objetivos y sigue el progreso hacia cada meta de ahorro.',
    image: {
      src: '/saving.png',
      alt: 'Seguimiento visual de metas de ahorro personales',
      width: 96,
      height: 40,
    },
  },
  {
    title: 'Registro de deudas',
    body: 'Registra deudas y lleva control de pagos o depósitos realizados.',
    image: {
      src: '/debts-picture.png',
      alt: 'Tarjeta de registro y control de deudas personales',
      width: 96,
      height: 40,
    },
  },
  {
    title: 'Notificaciones y Gmail',
    body: 'Recibe recordatorios de deudas, consejos de IA y sincroniza movimientos desde Gmail.',
    image: {
      src: '/notifications.png',
      alt: 'Notificaciones de deudas y sincronización con Gmail',
      width: 96,
      height: 40,
    },
    badge: 'Beta',
  },
] as const

function FeatureCard({
  title,
  body,
  image,
  badge,
}: {
  title: string
  body: string
  image: { src: string; alt: string; width: number; height: number }
  badge?: string
}) {
  return (
    <article className="rounded-[12px] border border-border bg-card p-6 text-left">
      <Image
        src={image.src}
        alt={image.alt}
        width={image.width}
        height={image.height}
        className="mb-4 h-20 w-auto"
      />
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-lg font-semibold text-foreground">{title}</h3>
        {badge ? (
          <span className="rounded-[8px] border border-border bg-secondary px-2 py-0.5 text-xs font-medium text-muted-foreground">
            {badge}
          </span>
        ) : null}
      </div>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
    </article>
  )
}

export default function GridBento() {
  return (
    <div className="mx-auto mt-10 flex w-full max-w-[1200px] flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[2fr_1fr]">
        {primaryFeatures.map((feature) => (
          <FeatureCard key={feature.title} {...feature} />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {secondaryFeatures.map((feature) => (
          <FeatureCard key={feature.title} {...feature} />
        ))}
      </div>
    </div>
  )
}
