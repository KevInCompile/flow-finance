import { APP_VERSION } from '@/lib/version'
import { cn } from '@/lib/utils'

export default function VersionBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'rounded-md bg-secondary px-[9px] py-1 text-[11px] font-semibold leading-[1.5] text-muted-foreground',
        className,
      )}
    >
      {`v${APP_VERSION}`}
    </span>
  )
}
