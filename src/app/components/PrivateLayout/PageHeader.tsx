import type { ReactNode } from 'react'

export default function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string
  subtitle: string
  action?: ReactNode
}) {
  return (
    <header className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between lg:gap-4">
      <div className="flex min-w-0 flex-col gap-[7px]">
        <h1 className="text-[30px] font-bold leading-[1.14] tracking-[-0.03em] text-[#f5f2f6] lg:text-[36px]">
          {title}
        </h1>
        <p className="text-[14px] text-[#b7b0bc] lg:text-[15px]">{subtitle}</p>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </header>
  )
}
