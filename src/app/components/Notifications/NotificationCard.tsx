'use client'

import {
  Bell,
  CalendarClock,
  ChevronRight,
  MailCheck,
  MailWarning,
  Target,
  Wallet,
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
  Wallet,
}

type NotificationCardProps = {
  item: NotificationRow
}

export default function NotificationCard({ item }: NotificationCardProps) {
  const router = useRouter()
  const { markRead } = useNotifications()
  const unread = item.read_at === null
  const visual = getNotificationVisual(item.type, item.href)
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
    <button
      type="button"
      onClick={() => void handleOpen()}
      className={cn(
        'flex w-full flex-col gap-3 p-[14px] text-left outline-none focus-visible:ring-2 focus-visible:ring-ring max-lg:gap-3 lg:flex-row lg:items-center lg:justify-between',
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
              <>
                <span
                  className="h-[7px] w-[7px] shrink-0 rounded-full bg-[#c994ff] lg:hidden"
                  aria-hidden="true"
                />
                <span className="sr-only">Sin leer</span>
              </>
            ) : null}
            <span
              className={cn(
                'min-w-0 break-words text-[14px] text-[#f5f2f6] [overflow-wrap:anywhere]',
                unread ? 'font-bold' : 'font-semibold',
              )}
            >
              {item.title}
            </span>
            {unread ? (
              <span
                className="hidden h-[7px] w-[7px] shrink-0 rounded-full bg-[#c994ff] lg:inline-block"
                aria-hidden="true"
              />
            ) : null}
          </div>
          <p className="mt-1 break-words text-[13px] text-[#b7b0bc] [overflow-wrap:anywhere]">
            {item.body}
          </p>
          <p className="mt-2 text-[12px] font-medium text-[#b7b0bc]">
            {formatNotificationDate(item.created_at)}
          </p>
        </div>
      </div>

      <span
        className={cn(
          'inline-flex min-h-[38px] items-center gap-1 self-end rounded-[8px] px-[11px] text-[12px] font-semibold text-[#d9b2ff] max-lg:min-h-[44px]',
          unread ? 'bg-[#32263c]' : 'bg-[#272427]',
        )}
      >
        {visual.ctaLabel}
        <ChevronRight size={14} aria-hidden="true" />
      </span>
    </button>
  )
}
