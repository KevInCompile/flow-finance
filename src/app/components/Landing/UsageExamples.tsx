import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import IconBox from './IconBox'

type ExampleCardProps = {
  title: string
  body: string
  icon: string
  iconClassName: string
  note: string
  children: ReactNode
}

function ExampleCard({
  title,
  body,
  icon,
  iconClassName,
  note,
  children,
}: ExampleCardProps) {
  return (
    <article className="flex min-w-0 flex-col gap-[13px] rounded-[14px] border border-[#383139] bg-card p-4 lg:gap-4 lg:p-[22px]">
      <div className="flex items-center gap-2.5">
        <IconBox
          icon={icon}
          className={cn('h-[34px] w-[34px] rounded-md', iconClassName)}
        />
        <h3 className="text-lg font-bold leading-[25px] text-foreground lg:text-[22px] lg:leading-[31px]">
          {title}
        </h3>
      </div>
      <p className="text-sm text-muted-foreground lg:min-h-10">{body}</p>
      <div className="rounded-[9px] border border-[#383139] bg-[#151315] p-3">
        {children}
      </div>
      <p className="text-xs font-medium leading-[17px] text-muted-foreground">
        {note}
      </p>
    </article>
  )
}

const PENDING_EXPENSES = [
  { name: 'Plan celular', due: 'Vence el 30 dic', amount: '$ 49.900' },
  { name: 'Streaming', due: 'Vence el 31 dic', amount: '$ 35.000' },
]

const SALARY_SPLIT = [
  {
    name: 'Esenciales',
    share: '50 %',
    amount: '$ 1.600.000',
    text: 'text-accent-foreground',
    bar: 'grow-[5] bg-brand-bright',
  },
  {
    name: 'Gustos',
    share: '30 %',
    amount: '$ 960.000',
    text: 'text-[#eac359]',
    bar: 'grow-[3] bg-[#eac359]',
  },
  {
    name: 'Ahorro e inversión',
    share: '20 %',
    amount: '$ 640.000',
    text: 'text-[#7ee2a6]',
    bar: 'grow-[2] bg-[#7ee2a6]',
  },
]

export default function UsageExamples() {
  return (
    <section
      aria-labelledby="landing-examples"
      className="px-5 pb-[38px] lg:pb-14"
    >
      <div className="mx-auto flex w-full max-w-[1088px] flex-col gap-4 lg:gap-[22px]">
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-semibold leading-[17px] text-brand-bright">
            EN LA PRÁCTICA
          </p>
          <h2
            id="landing-examples"
            className="text-[28px] font-bold leading-8 text-foreground lg:text-[40px] lg:leading-[46px]"
          >
            Dos formas de planear tu mes
          </h2>
          <p className="text-sm text-muted-foreground lg:text-base lg:leading-[22px]">
            Mira cómo se ven tus pagos y tu presupuesto con datos de ejemplo en
            pesos colombianos.
          </p>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-2 lg:gap-4">
          <ExampleCard
            title="Gastos fijos"
            body="Ten a la vista el arriendo, los servicios y las suscripciones. Revisa qué ya pagaste y qué está por vencer."
            icon="calendar-card"
            iconClassName="bg-[#312820]"
            note="2 de 4 gastos del mes ya están pagados."
          >
            <div className="flex items-center justify-between gap-2 pb-2.5">
              <div className="flex flex-col gap-0.5 font-semibold">
                <p className="text-[10px] leading-[14px] text-muted-foreground">
                  DICIEMBRE 2026
                </p>
                <p className="text-sm text-foreground">Por pagar</p>
              </div>
              <p className="whitespace-nowrap text-[19px] font-bold leading-[27px] text-[#eac359] lg:text-[23px] lg:leading-8">
                $ 84.900
              </p>
            </div>
            <ul>
              {PENDING_EXPENSES.map(({ name, due, amount }) => (
                <li
                  key={name}
                  className="flex items-center justify-between gap-[7px] border-t border-[#383139] py-2.5 last:pb-0"
                >
                  <div className="flex flex-col gap-px">
                    <p className="text-[13px] font-semibold leading-[18px] text-foreground">
                      {name}
                    </p>
                    <p className="text-[11px] leading-[15px] text-muted-foreground">
                      {due}
                    </p>
                  </div>
                  <p className="whitespace-nowrap text-[13px] font-semibold leading-[18px] text-foreground">
                    {amount}
                  </p>
                </li>
              ))}
            </ul>
          </ExampleCard>

          <ExampleCard
            title="Calculadora 50-30-20"
            body="Reparte tu sueldo entre gastos esenciales, gustos y ahorro. Usa el resultado como punto de partida."
            icon="calculator"
            iconClassName="bg-accent"
            note="Encuéntrala en el Blog."
          >
            <div className="flex flex-col gap-[9px]">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[13px] font-medium leading-[18px] text-muted-foreground">
                  Salario neto
                </p>
                <p className="whitespace-nowrap text-[17px] font-bold leading-6 text-foreground lg:text-xl lg:leading-7">
                  $ 3.200.000
                </p>
              </div>
              <div className="flex gap-[3px]" aria-hidden="true">
                {SALARY_SPLIT.map(({ name, bar }) => (
                  <div key={name} className={cn('h-1.5 basis-0 rounded-[3px]', bar)} />
                ))}
              </div>
              <ul className="flex flex-col gap-[9px]">
                {SALARY_SPLIT.map(({ name, share, amount, text }) => (
                  <li
                    key={name}
                    className="flex items-center gap-2 text-xs font-medium leading-[17px] text-muted-foreground"
                  >
                    <span className={cn('w-9 shrink-0 font-semibold', text)}>
                      {share}
                    </span>
                    <span className="min-w-0 flex-1">{name}</span>
                    <span className="whitespace-nowrap text-[13px] font-semibold leading-[18px] text-foreground">
                      {amount}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </ExampleCard>
        </div>
      </div>
    </section>
  )
}
