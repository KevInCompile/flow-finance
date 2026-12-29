'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signIn, useSession } from 'next-auth/react'
import { Bell, Gift, Menu, X } from 'lucide-react'
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  NotificationsProvider,
  useNotifications,
} from '@/app/components/Notifications/NotificationsContext'
import { formatUnreadBadge } from '@/app/components/Notifications/notification-ui'
import {
  NEWS_LAST_SEEN_KEY,
  NEWS_SEEN_EVENT,
  getLatestNewsVersion,
  hasUnreadNews,
} from '@/lib/news'
import { APP_VERSION } from '@/lib/version'
import {
  formatCurrencyDisplay,
  getSectionFromPath,
  isNavActive,
  QUICK_LINKS,
} from '@/lib/private-nav'
import { cn } from '@/lib/utils'
import Aside, { NavLinks, ShellFooter } from './Aside'

function useLiveCurrency(fallback = 'COP') {
  const [currency, setCurrency] = useState(fallback)

  useEffect(() => {
    const readCurrency = () => {
      try {
        setCurrency(localStorage.getItem('userCurrency') || fallback)
      } catch {
        setCurrency(fallback)
      }
    }
    readCurrency()
    window.addEventListener('currency-changed', readCurrency)
    return () => window.removeEventListener('currency-changed', readCurrency)
  }, [fallback])

  return currency
}

export function PrivateShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const currency = useLiveCurrency()
  const section = getSectionFromPath(pathname)
  const [menuOpen, setMenuOpen] = useState(false)
  const panelId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  const closeMenu = useCallback(() => setMenuOpen(false), [])

  useEffect(() => {
    closeMenu()
  }, [pathname, closeMenu])

  useEffect(() => {
    if (!menuOpen) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeMenu()
    }
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node
      if (panelRef.current?.contains(target)) return
      if (menuButtonRef.current?.contains(target)) return
      closeMenu()
    }

    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('touchstart', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('touchstart', onPointerDown)
    }
  }, [menuOpen, closeMenu])

  useEffect(() => {
    if (!menuOpen || !panelRef.current) return
    const panel = panelRef.current
    const focusable = () =>
      Array.from(
        panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
      )
    focusable()[0]?.focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return
      const items = focusable()
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    panel.addEventListener('keydown', onKeyDown)
    return () => panel.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  const hideQuickLinks = pathname === '/private/notifications'

  return (
    <NotificationsProvider>
      <div className="flex min-h-dvh w-full">
        <Aside currency={currency} />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="hidden h-[68px] items-center justify-between border-b border-[#2d2a2e] bg-[#171717] px-9 lg:flex">
            <nav
              aria-label="Breadcrumb"
              className="text-sm text-[#a9a4ae]"
            >
              <span>Panel financiero</span>
              <span className="mx-2 text-[#2d2a2e]">/</span>
              <span className="font-medium text-foreground">
                {section.breadcrumb}
              </span>
            </nav>
            <div className="flex items-center gap-[10px]">
              <NewsButton />
              <NotificationsBell />
              <div className="rounded-[8px] bg-[#242424] px-3 py-1.5 text-xs font-medium text-[#c4bec8]">
                {formatCurrencyDisplay(currency)}
              </div>
            </div>
          </header>

          <header className="flex h-[64px] items-center justify-between border-b border-[#2d2a2e] bg-[#171717] px-5 lg:hidden">
            <div className="text-base font-semibold text-foreground">
              Ghost Finance
            </div>
            <div className="flex items-center gap-[8px]">
              <NewsButton />
              <NotificationsBell />
              <button
                ref={menuButtonRef}
                type="button"
                className="inline-flex h-11 w-11 items-center justify-center rounded-[8px] text-[#c4bec8] outline-none transition-colors hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
                aria-expanded={menuOpen}
                aria-controls={panelId}
                onClick={() => setMenuOpen((open) => !open)}
              >
                {menuOpen ? (
                  <X size={22} aria-hidden="true" />
                ) : (
                  <Menu size={22} aria-hidden="true" />
                )}
              </button>
            </div>
          </header>

          {!hideQuickLinks ? (
            <div className="border-b border-[#2d2a2e] bg-[#171717] px-5 py-3 lg:hidden">
              <div className="mb-2 text-[11px] font-medium uppercase tracking-[0.08em] text-[#a9a4ae]">
                Accesos rápidos
              </div>
              <div className="flex gap-2 overflow-x-auto">
                {QUICK_LINKS.map((item) => {
                  const active = isNavActive(pathname, item.href)
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`inline-flex min-h-[44px] shrink-0 items-center rounded-[8px] px-4 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring ${
                        active
                          ? 'bg-[#2b2037] text-[#d9b2ff]'
                          : 'bg-[#242424] text-[#c4bec8] hover:bg-white/5'
                      }`}
                    >
                      {item.title}
                    </Link>
                  )
                })}
              </div>
            </div>
          ) : null}

          {menuOpen ? (
            <div className="fixed inset-0 z-40 lg:hidden">
              <div className="absolute inset-0 bg-black/60" aria-hidden="true" />
              <div
                ref={panelRef}
                id={panelId}
                role="dialog"
                aria-modal="true"
                aria-label="Menú de navegación"
                className="absolute left-4 right-4 top-4 z-50 flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden rounded-[12px] border border-[#39343b] bg-[#191919] p-4"
              >
                <div className="mb-4 flex shrink-0 items-start justify-between gap-3">
                  <div>
                    <div className="text-base font-semibold text-foreground">
                      Ghost Finance
                    </div>
                    <div className="mt-1 text-[11px] font-medium uppercase tracking-[0.08em] text-[#a9a4ae]">
                      Panel financiero
                    </div>
                  </div>
                  <button
                    type="button"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-[8px] text-[#c4bec8] outline-none transition-colors hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label="Cerrar menú"
                    onClick={closeMenu}
                  >
                    <X size={20} aria-hidden="true" />
                  </button>
                </div>
                <nav
                  className="min-h-0 flex-1 overflow-y-auto"
                  aria-label="Navegación móvil"
                >
                  <NavLinks variant="mobile" onNavigate={closeMenu} />
                </nav>
                <ShellFooter
                  currency={currency}
                  className="shrink-0 border-t border-[#2d2a2e] pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
                />
              </div>
            </div>
          ) : null}

          <main className="min-w-0 flex-1 px-5 py-6 lg:px-9 lg:pb-12 lg:pt-9">
            {children}
          </main>
        </div>
      </div>
    </NotificationsProvider>
  )
}

function useUnreadNewsDot() {
  const [unread, setUnread] = useState(false)

  useEffect(() => {
    const read = () => {
      try {
        const lastSeen = localStorage.getItem(NEWS_LAST_SEEN_KEY)
        setUnread(hasUnreadNews(lastSeen, getLatestNewsVersion()))
      } catch {
        setUnread(false)
      }
    }
    read()
    window.addEventListener(NEWS_SEEN_EVENT, read)
    return () => window.removeEventListener(NEWS_SEEN_EVENT, read)
  }, [])

  return unread
}

function NewsButton() {
  const pathname = usePathname()
  const unread = useUnreadNewsDot()
  const active = pathname === '/private/news'
  const ariaLabel = unread
    ? 'Novedades, hay novedades sin ver'
    : 'Novedades'

  return (
    <Link
      href="/private/news"
      aria-label={ariaLabel}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'relative inline-flex h-11 min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-[8px] outline-none focus-visible:ring-2 focus-visible:ring-ring lg:px-3',
        active
          ? 'border border-[#60417d] bg-[#2b2037] text-[#d9b2ff]'
          : 'bg-[#242424] text-[#c4bec8] hover:bg-white/10',
      )}
    >
      <Gift size={19} aria-hidden="true" />
      <span className="hidden text-[13px] font-medium lg:inline">Novedades</span>
      {unread ? (
        <span
          className="absolute right-[3px] top-[3px] h-[9px] w-[9px] rounded-full border border-[#171717] bg-[#dcac0a]"
          aria-hidden="true"
        />
      ) : null}
    </Link>
  )
}

function NotificationsBell() {
  const pathname = usePathname()
  const { unreadCount } = useNotifications()
  const active = pathname === '/private/notifications'
  const badge = formatUnreadBadge(unreadCount)
  const ariaLabel =
    unreadCount > 0
      ? `Notificaciones, ${unreadCount} sin leer`
      : 'Notificaciones'

  return (
    <Link
      href="/private/notifications"
      aria-label={ariaLabel}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] outline-none focus-visible:ring-2 focus-visible:ring-ring',
        active
          ? 'border border-[#60417d] bg-[#2b2037] text-[#d9b2ff]'
          : 'bg-[#242424] text-[#c4bec8] hover:bg-white/10',
      )}
    >
      <Bell size={19} aria-hidden="true" />
      {badge ? (
        <span className="absolute right-[2px] top-[2px] flex h-[16px] min-w-[16px] items-center justify-center rounded-[8px] bg-[#d9b2ff] px-[4px] text-[10px] font-bold leading-none text-[#231531]">
          {badge}
        </span>
      ) : null}
    </Link>
  )
}

export default function Head() {
  const { data: session } = useSession()

  return (
    <nav className="flex items-center justify-between px-6 py-5 sm:px-10">
      <div className="flex items-center gap-3">
        <span className="text-base font-semibold text-foreground">Ghost Finance</span>
        <span className="rounded-[8px] bg-[#242424] px-2.5 py-1 text-xs font-medium text-nav-foreground">
          v{APP_VERSION}
        </span>
      </div>
      {session ? (
        <Link
          href="/private/profile"
          className="inline-flex min-h-[44px] items-center rounded-[8px] px-4 text-sm font-medium text-nav-foreground transition-colors hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Ir al panel
        </Link>
      ) : (
        <button
          type="button"
          className="inline-flex min-h-[44px] items-center gap-1 rounded-[8px] px-4 text-sm font-medium text-nav-foreground transition-colors hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => signIn('google')}
        >
          Iniciar sesión ↗
        </button>
      )}
    </nav>
  )
}
