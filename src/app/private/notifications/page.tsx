'use client'

import Link from 'next/link'
import { useEffect, useState, type ReactNode } from 'react'
import { ArrowLeft, CheckCheck } from 'lucide-react'
import NotificationCard from '@/app/components/Notifications/NotificationCard'
import {
  groupNotifications,
  type NotificationFilter,
} from '@/app/components/Notifications/notification-ui'
import { useNotifications } from '@/app/components/Notifications/NotificationsContext'
import { cn } from '@/lib/utils'

export default function NotificationsPage() {
  const {
    items,
    unreadCount,
    loading,
    error,
    refresh,
    markAllRead,
  } = useNotifications()
  const [filter, setFilter] = useState<NotificationFilter>('all')

  useEffect(() => {
    void refresh({
      unreadOnly: filter === 'unread',
      limit: 20,
    })
  }, [filter, refresh])

  const { recent, earlier } = groupNotifications(items, filter)

  return (
    <section className="mx-auto flex w-full max-w-[940px] flex-col gap-[22px] max-lg:gap-[16px]">
      <Link
        href="/private/profile"
        className="inline-flex min-h-[44px] items-center gap-2 text-[13px] font-medium text-[#b7b0bc] outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        ← Volver al panel
      </Link>

      <header>
        <h1 className="text-[36px] font-bold leading-[1.14] tracking-[-0.03em] text-[#f5f2f6] max-lg:text-[30px]">
          Notificaciones
        </h1>
        <p className="mt-[6px] text-[15px] text-[#b7b0bc] max-lg:text-[14px]">
          Revisa tus avisos de pagos y metas de ahorro.
        </p>
      </header>

      <div className="flex flex-col gap-[16px] rounded-[12px] border border-[#343034] bg-[#191919] p-[14px] lg:p-[20px]">
        <div className="flex flex-col items-start gap-[10px] lg:flex-row lg:items-center lg:justify-between lg:gap-3">
          <div
            role="tablist"
            aria-label="Filtro de notificaciones"
            className="inline-flex items-center gap-[4px] rounded-[10px] bg-[#242424] p-[3px]"
          >
            <FilterTab
              active={filter === 'all'}
              onClick={() => setFilter('all')}
              label="Todas"
            />
            <FilterTab
              active={filter === 'unread'}
              onClick={() => setFilter('unread')}
              label="No leídas"
              badge={unreadCount}
            />
          </div>

          {unreadCount > 0 ? (
            <button
              type="button"
              onClick={() => void markAllRead()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[8px] px-[11px] text-[12px] font-semibold text-[#d9b2ff] outline-none transition-colors hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <CheckCheck size={16} aria-hidden="true" />
              Marcar todas como leídas
            </button>
          ) : null}
        </div>

        <div className="h-px w-full bg-[#343034]" />

        {loading ? (
          <div className="flex flex-col gap-[8px]">
            {[1, 2, 3].map((key) => (
              <div
                key={key}
                className="h-[92px] animate-pulse rounded-[10px] bg-[#242424]"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-[10px] bg-[#2b2021] p-4 text-[#f87171]">
            <p className="text-sm">{error}</p>
            <button
              type="button"
              className="mt-3 inline-flex min-h-[44px] items-center rounded-[8px] bg-[#242424] px-4 text-[13px] font-semibold text-[#f5f2f6] outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() =>
                void refresh({
                  unreadOnly: filter === 'unread',
                  limit: 20,
                })
              }
            >
              Reintentar
            </button>
          </div>
        ) : filter === 'unread' && recent.length === 0 ? (
          <div className="flex flex-col items-center py-[24px] text-center">
            <div className="rounded-[12px] bg-[#2b2037] p-[12px] text-[#d9b2ff]">
              <CheckCheck size={24} aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-[18px] font-bold text-[#f5f2f6]">
              Estás al día
            </h2>
            <p className="mt-2 max-w-md text-[13px] text-[#b7b0bc]">
              No tienes notificaciones sin leer. Puedes ver los avisos anteriores
              en Todas.
            </p>
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="mt-4 inline-flex min-h-[44px] items-center rounded-[8px] bg-[#242424] px-4 text-[13px] font-semibold text-[#f5f2f6] outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Ver todas
            </button>
          </div>
        ) : filter === 'all' && recent.length === 0 && earlier.length === 0 ? (
          <div className="flex flex-col items-center py-[24px] text-center">
            <h2 className="text-[18px] font-bold text-[#f5f2f6]">
              Sin notificaciones
            </h2>
            <p className="mt-2 max-w-md text-[13px] text-[#b7b0bc]">
              Aquí verás avisos de vencimientos, metas de ahorro y sincronización
              de Gmail.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-[16px]">
            {recent.length > 0 ? (
              <NotificationGroup title="Recientes">
                {recent.map((item) => (
                  <NotificationCard key={item.id} item={item} />
                ))}
              </NotificationGroup>
            ) : null}
            {filter === 'all' && earlier.length > 0 ? (
              <NotificationGroup title="Anteriores">
                {earlier.map((item) => (
                  <NotificationCard key={item.id} item={item} />
                ))}
              </NotificationGroup>
            ) : null}
          </div>
        )}
      </div>
    </section>
  )
}

function FilterTab({
  active,
  onClick,
  label,
  badge,
}: {
  active: boolean
  onClick: () => void
  label: string
  badge?: number
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        'inline-flex min-h-[44px] items-center gap-2 rounded-[8px] px-[12px] text-[13px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring lg:min-h-[38px]',
        active ? 'bg-[#2b2037] text-[#d9b2ff]' : 'text-[#b7b0bc]',
      )}
    >
      {label}
      {typeof badge === 'number' ? (
        <span
          className={cn(
            'rounded-[8px] px-[8px] py-[3px] text-[11px] font-bold text-[#d9b2ff]',
            active ? 'bg-[#453052]' : 'bg-[#34283d]',
          )}
        >
          {badge}
        </span>
      ) : null}
    </button>
  )
}

function NotificationGroup({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-[8px]">
      <h2 className="text-[13px] font-semibold text-[#c994ff]">{title}</h2>
      {children}
    </div>
  )
}
