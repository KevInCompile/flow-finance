import Image from 'next/image'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import IconBox from './IconBox'

type PreviewCardProps = {
  label: string
  labelClassName: string
  className: string
  children: ReactNode
}

function PreviewCard({
  label,
  labelClassName,
  className,
  children,
}: PreviewCardProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-2 rounded-[16px] border px-[14px] py-3 lg:gap-3 lg:px-6 lg:py-5',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p
          className={cn(
            'text-[10px] font-semibold leading-[14px] lg:text-[11px] lg:leading-[15px]',
            labelClassName,
          )}
        >
          {label}
        </p>
        <span className="rounded-[6px] bg-[#302735] px-2 py-1 text-[10px] font-semibold leading-[14px] text-[#d4cad8]">
          Ejemplo
        </span>
      </div>
      {children}
    </div>
  )
}

const BALANCE_BARS = [
  { name: 'Ingresos', amount: '$ 3.450.000', bar: 'w-full bg-[#7cdba0]' },
  { name: 'Gastos', amount: '$ 2.180.500', bar: 'w-[63.2%] bg-[#ef9d9a]' },
]

export function BalancePreview() {
  return (
    <PreviewCard
      label="BALANCE DE DICIEMBRE"
      labelClassName="text-[#dbbdff]"
      className="border-[#412e50] bg-[#211a2a]"
    >
      <div className="flex flex-col gap-1.5 rounded-[11px] border border-[#433549] bg-[#171518] px-3 py-[9px] lg:gap-2.5 lg:px-4 lg:py-[13px]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-col gap-px">
            <p className="text-[11px] font-medium leading-[15px] text-muted-foreground">
              Saldo del mes
            </p>
            <p className="whitespace-nowrap text-[25px] font-bold leading-[34px] text-[#f0c352] lg:text-[32px] lg:leading-9">
              $ 1.269.500
            </p>
          </div>
          <span className="rounded-[6px] bg-[#352844] px-2 py-1 text-[10px] font-semibold leading-[14px] text-[#dbbdff]">
            COP
          </span>
        </div>
        {BALANCE_BARS.map(({ name, amount, bar }) => (
          <div key={name} className="flex flex-col gap-1">
            <div className="flex justify-between gap-[7px] text-xs">
              <span className="font-medium text-[#d4cad8]">{name}</span>
              <span className="whitespace-nowrap font-semibold text-foreground">
                {amount}
              </span>
            </div>
            <div className="overflow-hidden rounded bg-[#403349]" aria-hidden="true">
              <div className={cn('h-1 rounded lg:h-1.5', bar)} />
            </div>
          </div>
        ))}
      </div>
    </PreviewCard>
  )
}

export function GoalsPreview() {
  return (
    <PreviewCard
      label="METAS Y DEUDAS"
      labelClassName="text-[#f0c352]"
      className="border-[#493b2b] bg-[#26201b]"
    >
      <div className="flex items-center gap-[11px] rounded-[11px] border border-[#483a32] bg-[#171518] px-[11px] py-[9px] lg:gap-[15px] lg:px-[15px] lg:py-3">
        <div className="relative flex h-[66px] w-[66px] shrink-0 items-center justify-center lg:h-[84px] lg:w-[84px]">
          <Image
            src="/landing/ring-track.svg"
            alt=""
            width={84}
            height={84}
            className="absolute inset-0 h-full w-full"
          />
          <span className="absolute bottom-[5.45%] left-1/2 right-0 top-0">
            <Image
              src="/landing/ring-progress.svg"
              alt=""
              width={42}
              height={79}
              className="h-full w-full"
            />
          </span>
          <p className="relative whitespace-nowrap text-[17px] font-bold leading-[23px] text-[#f0c352] lg:text-[22px] lg:leading-[30px]">
            43 %
          </p>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-[3px] font-medium">
          <p className="text-[15px] font-bold leading-5 text-foreground lg:text-lg lg:leading-6">
            Viaje a Cartagena
          </p>
          <p className="text-xs text-[#d4cad8] lg:text-sm lg:leading-[19px]">
            $ 850.000 de $ 2.000.000
          </p>
          <p className="text-[11px] leading-[15px] text-muted-foreground">
            Meta de ahorro
          </p>
        </div>
      </div>
      <div className="flex items-center gap-[9px] rounded-container border border-[#483a32] bg-[#171518] px-2.5 py-[9px] lg:px-[14px] lg:py-[11px]">
        <IconBox icon="calendar" className="h-[30px] w-[30px] rounded-[7px] bg-[#342a25]" />
        <div className="flex min-w-0 flex-1 flex-col gap-px">
          <p className="text-xs font-semibold text-foreground">Próxima cuota</p>
          <p className="text-[11px] leading-[15px] text-muted-foreground">
            15 ene 2027
          </p>
        </div>
        <p className="whitespace-nowrap text-[13px] font-bold leading-[18px] text-[#f0c352] lg:text-[17px] lg:leading-[23px]">
          $ 219.097
        </p>
      </div>
    </PreviewCard>
  )
}

const NOTICES = [
  {
    title: 'Pago registrado',
    body: 'Registraste $ 206.694 para Compra de portátil.',
    icon: 'bell',
    iconSize: 19,
    iconClassName: 'h-[33px] w-[33px] bg-[#31253f]',
    titleClassName: 'text-[#dbbdff]',
  },
  {
    title: 'Consejo con IA · beta',
    body: 'Agrupa tus viajes en Uber y fija un tope semanal para transporte.',
    icon: 'ai-gold',
    iconSize: 18,
    iconClassName: 'h-8 w-8 bg-[#372b20]',
    titleClassName: 'text-[#f0c352]',
  },
]

export function NoticesPreview() {
  return (
    <PreviewCard
      label="AVISOS Y CONSEJOS"
      labelClassName="text-[#dbbdff]"
      className="border-[#402f53] bg-[#22192c]"
    >
      {NOTICES.map((notice) => (
        <div
          key={notice.title}
          className="flex items-start gap-[9px] rounded-[11px] border border-[#453750] bg-[#171518] px-[11px] py-[9px] lg:gap-3 lg:px-[14px] lg:py-3"
        >
          <IconBox
            icon={notice.icon}
            size={notice.iconSize}
            className={cn('rounded-md', notice.iconClassName)}
          />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p
              className={cn(
                'text-[13px] font-semibold leading-[18px] lg:text-[15px] lg:leading-5',
                notice.titleClassName,
              )}
            >
              {notice.title}
            </p>
            <p className="text-xs text-[#d4cad8] lg:text-[13px] lg:leading-[18px]">
              {notice.body}
            </p>
          </div>
        </div>
      ))}
    </PreviewCard>
  )
}
