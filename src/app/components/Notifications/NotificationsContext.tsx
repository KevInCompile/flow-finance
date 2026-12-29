'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { NotificationRow } from '@/lib/notifications'

type NotificationsResponse = {
  items: NotificationRow[]
  unreadCount: number
}

type RefreshOptions = {
  unreadOnly?: boolean
  limit?: number
}

type NotificationsContextValue = {
  items: NotificationRow[]
  unreadCount: number
  loading: boolean
  error: string | null
  refresh: (options?: RefreshOptions) => Promise<void>
  markRead: (id: number) => Promise<void>
  markAllRead: () => Promise<void>
}

const NotificationsContext = createContext<NotificationsContextValue | null>(
  null,
)

async function fetchNotifications(
  options: RefreshOptions = {},
): Promise<NotificationsResponse> {
  const params = new URLSearchParams()
  params.set('limit', String(options.limit ?? 20))
  if (options.unreadOnly) params.set('unreadOnly', 'true')

  const response = await fetch(`/api/notifications?${params.toString()}`, {
    method: 'GET',
    credentials: 'same-origin',
  })

  if (response.status === 429) {
    throw new Error('Demasiadas solicitudes. Intenta de nuevo en un momento.')
  }
  if (!response.ok) {
    throw new Error('No se pudieron cargar las notificaciones.')
  }

  return (await response.json()) as NotificationsResponse
}

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<NotificationRow[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const mountedRef = useRef(true)
  const requestIdRef = useRef(0)
  const itemsRef = useRef(items)
  const unreadCountRef = useRef(unreadCount)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  useEffect(() => {
    itemsRef.current = items
  }, [items])

  useEffect(() => {
    unreadCountRef.current = unreadCount
  }, [unreadCount])

  const refresh = useCallback(async (options?: RefreshOptions) => {
    const requestId = ++requestIdRef.current
    setLoading(true)
    setError(null)
    try {
      const data = await fetchNotifications(options)
      if (!mountedRef.current || requestId !== requestIdRef.current) return
      setItems(data.items)
      itemsRef.current = data.items
      unreadCountRef.current = data.unreadCount
      setUnreadCount(data.unreadCount)
    } catch (err) {
      if (!mountedRef.current || requestId !== requestIdRef.current) return
      setError(err instanceof Error ? err.message : 'Error desconocido')
    } finally {
      if (mountedRef.current && requestId === requestIdRef.current) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    void refresh({ limit: 20 })
  }, [refresh])

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void refresh({ limit: 20 })
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [refresh])

  const markRead = useCallback(async (id: number) => {
    const previous = itemsRef.current.find((item) => item.id === id)
    if (!previous || previous.read_at !== null) return

    const readAt = new Date().toISOString()
    setItems((current) =>
      current.map((item) =>
        item.id === id && item.read_at === null
          ? { ...item, read_at: readAt }
          : item,
      ),
    )
    setUnreadCount((current) => {
      const next = Math.max(0, current - 1)
      unreadCountRef.current = next
      return next
    })

    try {
      const response = await fetch(`/api/notifications/${id}`, {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ read: true }),
      })
      if (!response.ok) throw new Error('mark-read-failed')
      const updated = (await response.json()) as NotificationRow
      if (!mountedRef.current) return
      setItems((current) =>
        current.map((item) => (item.id === id ? updated : item)),
      )
    } catch {
      if (!mountedRef.current) return
      setItems((current) =>
        current.map((item) => (item.id === id ? previous : item)),
      )
      setUnreadCount((current) => {
        const next = current + 1
        unreadCountRef.current = next
        return next
      })
    }
  }, [])

  const markAllRead = useCallback(async () => {
    const previousTotalUnread = unreadCountRef.current
    if (previousTotalUnread === 0) return

    const previousUnreadItems = itemsRef.current.filter(
      (item) => item.read_at === null,
    )
    const readAt = new Date().toISOString()
    setItems((current) =>
      current.map((item) =>
        item.read_at === null ? { ...item, read_at: readAt } : item,
      ),
    )
    unreadCountRef.current = 0
    setUnreadCount(0)

    try {
      const response = await fetch('/api/notifications/read-all', {
        method: 'POST',
        credentials: 'same-origin',
      })
      if (!response.ok) throw new Error('mark-all-failed')
    } catch {
      if (!mountedRef.current) return
      setItems((current) =>
        current.map((item) => {
          const prior = previousUnreadItems.find((entry) => entry.id === item.id)
          return prior ?? item
        }),
      )
      setUnreadCount((current) => {
        const next =
          current === 0 ? previousTotalUnread : current + previousTotalUnread
        unreadCountRef.current = next
        return next
      })
    }
  }, [])

  const value = useMemo(
    () => ({
      items,
      unreadCount,
      loading,
      error,
      refresh,
      markRead,
      markAllRead,
    }),
    [items, unreadCount, loading, error, refresh, markRead, markAllRead],
  )

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  )
}

export function useNotifications(): NotificationsContextValue {
  const ctx = useContext(NotificationsContext)
  if (!ctx) {
    throw new Error('useNotifications must be used within NotificationsProvider')
  }
  return ctx
}
