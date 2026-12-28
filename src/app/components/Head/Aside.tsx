'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from 'next-auth/react'
import {
  BookOpen,
  Calendar,
  ChartBarStacked,
  CreditCard,
  LayoutDashboard,
  LogOut,
  PiggyBank,
  Settings,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  formatCurrencyDisplay,
  isNavActive,
  PRIVATE_NAV,
} from '@/lib/private-nav'

const NAV_ICONS: Record<(typeof PRIVATE_NAV)[number]['href'], LucideIcon> = {
  '/private/profile': LayoutDashboard,
  '/private/accounts': Wallet,
  '/private/debts': CreditCard,
  '/private/fixed-expenses': Calendar,
  '/private/saving-goals': PiggyBank,
  '/private/categories': ChartBarStacked,
  '/private/blog': BookOpen,
  '/private/settings': Settings,
}

type NavLinksProps = {
  variant: 'desktop' | 'mobile'
  onNavigate?: () => void
}

export function NavLinks({ variant, onNavigate }: NavLinksProps) {
  const pathname = usePathname()

  return (
    <ul
      className={cn(
        'flex flex-col',
        variant === 'desktop' ? 'gap-1' : 'gap-2',
      )}
    >
      {PRIVATE_NAV.map((item) => {
        const Icon = NAV_ICONS[item.href]
        const active = isNavActive(pathname, item.href)
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? 'page' : undefined}
              onClick={onNavigate}
              className={cn(
                'flex items-center gap-3 rounded-[8px] text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                variant === 'desktop' ? 'min-h-10 px-3 py-2' : 'min-h-[44px] px-3 py-2.5',
                active
                  ? 'bg-[#2b2037] text-[#d9b2ff]'
                  : variant === 'mobile'
                    ? 'bg-[#242424] text-[#c4bec8] hover:bg-white/5 hover:text-foreground'
                    : 'text-[#c4bec8] hover:bg-white/5 hover:text-foreground',
              )}
            >
              <Icon size={18} aria-hidden="true" />
              <span>{item.title}</span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

type ShellFooterProps = {
  currency: string
  className?: string
}

export function ShellFooter({ currency, className }: ShellFooterProps) {
  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <div className="rounded-[8px] bg-[#242424] px-3 py-2 text-xs font-medium text-[#c4bec8]">
        {formatCurrencyDisplay(currency)}
      </div>
      <button
        type="button"
        onClick={() => signOut({ callbackUrl: '/' })}
        className="flex min-h-[44px] items-center justify-center gap-2 rounded-[8px] border border-[#2d2a2e] px-3 text-sm font-medium text-[#c4bec8] outline-none transition-colors hover:bg-white/5 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring lg:min-h-10"
      >
        <LogOut size={18} aria-hidden="true" />
        Cerrar sesión
      </button>
    </div>
  )
}

type AsideProps = {
  currency: string
}

export default function Aside({ currency }: AsideProps) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-[216px] shrink-0 flex-col overflow-hidden border-r border-[#2d2a2e] bg-[#171717] p-5 lg:flex">
      <div className="shrink-0 pb-6">
        <div className="text-base font-semibold text-foreground">
          Ghost Finance
        </div>
        <div className="mt-1 text-[11px] font-medium uppercase tracking-[0.08em] text-[#a9a4ae]">
          Panel financiero
        </div>
      </div>
      <nav className="min-h-0 flex-1 overflow-y-auto" aria-label="Navegación">
        <NavLinks variant="desktop" />
      </nav>
      <ShellFooter currency={currency} className="shrink-0 pt-5" />
    </aside>
  )
}
