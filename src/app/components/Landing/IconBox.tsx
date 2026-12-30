import Image from 'next/image'
import { cn } from '@/lib/utils'

type IconBoxProps = {
  /** File name in /public/landing, without extension. */
  icon: string
  /** Intrinsic size of the icon in pixels. */
  size?: number
  className?: string
}

export default function IconBox({ icon, size = 18, className }: IconBoxProps) {
  return (
    <span
      className={cn('flex shrink-0 items-center justify-center', className)}
      aria-hidden="true"
    >
      <Image src={`/landing/${icon}.svg`} alt="" width={size} height={size} />
    </span>
  )
}
