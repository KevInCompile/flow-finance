'use client'

import {
  Bell,
  CalendarClock,
  ChevronRight,
  MailCheck,
  MailWarning,
  Target,
  type LucideIcon,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import type { NotificationRow } from '@/lib/notifications'
import { cn } from '@/lib/utils'
import {
  formatNotificationDate,
  getNotificationVisual,
  isSafeClientHref,
} from './notification-ui'
import { useNotifications } from './NotificationsContext'

const ICONS: Record<ReturnType<typeof getNotificationVisual>['icon'], LucideIcon> = {
  CalendarClock,
  Target,
  MailCheck,
  MailWarning,
  Bell,
}

type NotificationCardProps = {
  item: NotificationRow
}

export default function NotificationCard({ item }: NotificationCardProps) {
  const router = useRouter()
  const { markRead } = useNotifications()
  const unread = item.read_at === null
  const visual = getNotificationVisual(item.type)
  const Icon = ICONS[visual.icon]

  const handleOpen = async () => {
    if (unread) {
      await markRead(item.id)
    }
    if (isSafeClientHref(item.href)) {
      router.push(item.href)
    }
  }

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => void handleOpen()}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          void handleOpen()
        }
      }}
      className={cn(
        'flex cursor-pointer flex-col gap-3 p-[14px] outline-none focus-visible:ring-2 focus-visible:ring-ring max-lg:gap-3 lg:flex-row lg:items-center lg:justify-between',
        unread
          ? 'rounded-[10px] border border-[#483551] bg-[#211b27]'
          : 'rounded-[10px] border border-[#343034] bg-[#1c1b1d]',
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <div
          className={cn(
            'flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[8px] p-[8px]',
            visual.chipClass,
          )}
        >
          <Icon size={18} aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            {unread ? (
              <span
                className="h-[7px] w-[7px] shrink-0 rounded-full bg-[#c994ff] lg:hidden"
                aria-hidden="true"
              />
            ) : null}
            <h3
              className={cn(
                'min-w-0 truncate text-[14px] text-[#f5f2f6]',
                unread ? 'font-bold' : 'font-semibold',
              )}
            >
              {item.title}
            </h3>
            {unread ? (
              <span
                className="hidden h-[7px] w-[7px] shrink-0 rounded-full bg-[#c994ff] lg:inline-block"
                aria-hidden="true"
              />
            ) : null}
          </div>
          <p className="mt-1 text-[13px] text-[#b7b0bc]">{item.body}</p>
          <p className="mt-2 text-[12px] font-medium text-[#b7b0bc]">
            {formatNotificationDate(item.created_at)}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation()
          void handleOpen()
        }}
        className={cn(
          'inline-flex min-h-[38px] items-center gap-1 self-end rounded-[8px] px-[11px] text-[12px] font-semibold text-[#d9b2ff] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring max-lg:min-h-[44px]',
          unread
            ? 'bg-[#32263c] hover:bg-[#3f2f4d]'
            : 'bg-[#272427] hover:bg-white/10',
        )}
      >
        {visual.ctaLabel}
        <ChevronRight size={14} aria-hidden="true" />
      </button>
    </article>
  )
}
