import type { ReactNode } from 'react'

export default function SectionBar({
  title,
  action,
}: {
  title: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-[18px] font-semibold text-[#c994ff]">{title}</h2>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
}
