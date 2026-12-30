import type { ComponentType } from 'react'
import { cn } from '@/lib/utils'
import { BalancePreview, GoalsPreview, NoticesPreview } from './ChapterPreviews'
import IconBox from './IconBox'

type Tool = { title: string; body: string; icon: string; iconSize?: number }

type Chapter = {
  eyebrow: string
  title: string
  tone: 'purple' | 'gold'
  Preview: ComponentType
  tools: Tool[]
}

const TONES = {
  purple: { eyebrow: 'text-[#dbbdff]', icon: 'bg-accent' },
  gold: { eyebrow: 'text-[#f0c352]', icon: 'bg-[#2d261d]' },
}

const CHAPTERS: Chapter[] = [
  {
    eyebrow: '01 / ORGANIZA',
    title: 'Entiende tu dinero',
    tone: 'purple',
    Preview: BalancePreview,
    tools: [
      {
        title: 'Resumen mensual',
        body: 'Compara ingresos y gastos, revisa tu saldo y encuentra movimientos por categoría.',
        icon: 'summary',
      },
      {
        title: 'Cuentas y categorías',
        body: 'Separa tus saldos por cuenta y agrupa los movimientos por categoría para ver en qué gastas.',
        icon: 'bank',
      },
      {
        title: 'Tu moneda, tus cifras',
        body: 'Elige la divisa en la que quieres ver tus montos, incluido el peso colombiano (COP).',
        icon: 'currency',
        iconSize: 14,
      },
    ],
  },
  {
    eyebrow: '02 / PLANEA',
    title: 'Avanza hacia tus metas',
    tone: 'gold',
    Preview: GoalsPreview,
    tools: [
      {
        title: 'Metas de ahorro',
        body: 'Fija una meta, registra aportes y sigue tu progreso hasta alcanzar el monto.',
        icon: 'goal',
      },
      {
        title: 'Registro de deudas',
        body: 'Consulta próximas cuotas, intereses, amortización e historial de pagos.',
        icon: 'debt',
      },
    ],
  },
  {
    eyebrow: '03 / REVISA',
    title: 'Sigue lo importante',
    tone: 'purple',
    Preview: NoticesPreview,
    tools: [
      {
        title: 'Notificaciones · beta',
        body: 'Elige qué avisos ver en la campana: deudas, avances de metas o resumen mensual.',
        icon: 'bell',
        iconSize: 19,
      },
      {
        title: 'Consejos con IA',
        body: 'Agrega tu clave de API en Configuración para pedir sugerencias basadas en tus registros. La función está en beta.',
        icon: 'ai-purple',
      },
    ],
  },
]

function FeatureChapter({
  chapter: { eyebrow, title, tone, Preview, tools },
  mirrored,
}: {
  chapter: Chapter
  mirrored: boolean
}) {
  const textColumn = mirrored ? 'lg:col-start-2' : 'lg:col-start-1'

  return (
    // The outer 1fr rows absorb spare height, keeping title and tools together and centred.
    <article
      className={cn(
        'grid grid-cols-[minmax(0,1fr)] gap-y-2 lg:grid-rows-[1fr_auto_auto_1fr] lg:gap-x-[50px] lg:gap-y-0',
        mirrored
          ? 'lg:grid-cols-[minmax(0,540px)_minmax(0,1fr)]'
          : 'lg:grid-cols-[minmax(0,1fr)_minmax(0,540px)]',
      )}
    >
      <div className={cn('flex flex-col gap-1 lg:row-start-2', textColumn)}>
        <p
          className={cn(
            'text-[11px] font-semibold leading-[15px]',
            TONES[tone].eyebrow,
          )}
        >
          {eyebrow}
        </p>
        <h3 className="text-[23px] font-bold leading-[31px] text-foreground lg:text-[34px] lg:leading-[39px]">
          {title}
        </h3>
      </div>

      <div
        className={cn(
          'lg:row-span-4 lg:row-start-1 lg:self-center',
          mirrored ? 'lg:col-start-1' : 'lg:col-start-2',
        )}
      >
        <Preview />
      </div>

      <ul
        className={cn(
          'flex flex-col gap-[7px] lg:row-start-3 lg:mt-[14px] lg:gap-2.5',
          textColumn,
        )}
      >
        {tools.map((tool) => (
          <li key={tool.title} className="flex items-start gap-2">
            <IconBox
              icon={tool.icon}
              size={tool.iconSize}
              className={cn('h-[26px] w-[26px] rounded-[7px]', TONES[tone].icon)}
            />
            <div className="flex min-w-0 flex-1 flex-col gap-px">
              <p className="text-[13px] font-semibold leading-[18px] text-foreground lg:text-[15px] lg:leading-5">
                {tool.title}
              </p>
              <p className="text-xs text-muted-foreground lg:text-[13px] lg:leading-[18px]">
                {tool.body}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </article>
  )
}

export default function FeatureTour() {
  return (
    <section
      aria-labelledby="landing-features"
      className="px-5 pb-8 pt-[38px] lg:pb-[58px] lg:pt-[68px]"
    >
      <div className="mx-auto flex w-full max-w-[1088px] flex-col gap-[22px] lg:gap-9">
        <div className="flex flex-col gap-1.5 text-center">
          <p className="text-[13px] font-semibold leading-[1.5] tracking-[0.04em] text-brand-bright">
            FUNCIONALIDADES
          </p>
          <h2
            id="landing-features"
            className="text-[29px] font-bold leading-[1.09] tracking-[-0.04em] text-foreground lg:text-[41px]"
          >
            Todo lo que puedes hacer
          </h2>
        </div>

        <div className="flex flex-col divide-y divide-[#332d37]">
          {CHAPTERS.map((chapter, index) => (
            <div
              key={chapter.title}
              className="py-[13px] first:pt-0 last:pb-0 lg:py-7"
            >
              <FeatureChapter chapter={chapter} mirrored={index % 2 === 1} />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
