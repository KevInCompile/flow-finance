'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import { ArrowRight, ChevronRight } from 'lucide-react'
import PageHeader from '@/app/components/PrivateLayout/PageHeader'
import SectionBar from '@/app/components/PrivateLayout/SectionBar'
import {
  NEWS_BASICS,
  NEWS_LAST_SEEN_KEY,
  NEWS_SEEN_EVENT,
  NEWS_WELCOME_DISMISSED_KEY,
  formatNewsDate,
  getFeaturedNews,
  getLatestNewsVersion,
  getNewsHistory,
  kindLabel,
  type NewsItem,
  type NewsKind,
} from '@/lib/news'
import { cn } from '@/lib/utils'

function markNewsSeen() {
  try {
    const latest = getLatestNewsVersion()
    if (latest) {
      localStorage.setItem(NEWS_LAST_SEEN_KEY, latest)
    }
    localStorage.setItem(NEWS_WELCOME_DISMISSED_KEY, '1')
    window.dispatchEvent(new Event(NEWS_SEEN_EVENT))
  } catch {
    // localStorage may be unavailable
  }
}

function KindBadge({ kind }: { kind: NewsKind }) {
  return (
    <span
      className={cn(
        'inline-flex rounded-[6px] px-2 py-0.5 text-[11px] font-semibold',
        kind === 'feature'
          ? 'bg-[#2b2037] text-[#d9b2ff]'
          : 'bg-[#242424] text-[#c4bec8]',
      )}
    >
      {kindLabel(kind)}
    </span>
  )
}

function FeaturedCard({ item }: { item: NewsItem }) {
  const cta = item.cta ?? 'Probar'
  return (
    <article className="flex flex-col gap-3 rounded-[12px] border border-[#60417d] bg-[#191919] p-4 lg:gap-3.5 lg:p-[22px]">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex rounded-[6px] bg-[#2b2037] px-2 py-0.5 text-[11px] font-semibold text-[#d9b2ff]">
          Lo más reciente
        </span>
        <KindBadge kind={item.kind} />
      </div>
      {item.version ? (
        <p className="text-[12px] font-medium text-[#a9a4ae]">v{item.version}</p>
      ) : null}
      <div className="flex flex-col gap-2">
        <h2 className="text-[20px] font-bold leading-[1.2] text-[#f5f2f6] lg:text-[24px]">
          {item.title}
        </h2>
        <p className="text-[14px] leading-relaxed text-[#b7b0bc]">{item.body}</p>
        <p className="text-[12px] text-[#a9a4ae]">
          Dónde encontrarla: {item.where}
        </p>
      </div>
      <Link
        href={item.href}
        className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-[8px] bg-[#dcac0a] px-4 text-[13px] font-semibold text-[#171309] outline-none transition-colors hover:bg-[#e5b81a] focus-visible:ring-2 focus-visible:ring-ring lg:w-auto lg:self-start"
      >
        {cta}
        <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </article>
  )
}

function HistoryRow({ item }: { item: NewsItem }) {
  const cta = item.cta ?? 'Probar'
  return (
    <li className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <div className="min-w-0 flex-1">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <KindBadge kind={item.kind} />
          {item.version ? (
            <span className="text-[12px] font-medium text-[#a9a4ae]">
              v{item.version}
            </span>
          ) : null}
          <span className="text-[12px] text-[#a9a4ae]">
            {formatNewsDate(item.date)}
          </span>
        </div>
        <h3 className="text-[16px] font-semibold text-[#f5f2f6]">{item.title}</h3>
        <p className="mt-1 text-[13px] leading-relaxed text-[#b7b0bc]">
          {item.body}
        </p>
        <p className="mt-2 text-[12px] text-[#a9a4ae]">Dónde: {item.where}</p>
      </div>
      <Link
        href={item.href}
        className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-[8px] bg-[#242424] px-3.5 text-[13px] font-semibold text-[#d9b2ff] outline-none transition-colors hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-ring sm:self-center"
      >
        {cta}
        <ArrowRight size={14} aria-hidden="true" />
      </Link>
    </li>
  )
}

function BasicsPanel() {
  return (
    <aside className="rounded-[12px] border border-[#343034] bg-[#191919] p-4 lg:p-5">
      <h2 className="text-[18px] font-semibold text-[#d3a5ff]">
        Lo que puedes hacer
      </h2>
      <p className="mt-1 text-[13px] text-[#b7b0bc]">
        Si estás empezando, estas son las bases.
      </p>
      <ul className="mt-4 divide-y divide-[#2d2a2e]">
        {NEWS_BASICS.map((item) => (
          <li key={item.id}>
            <Link
              href={item.href}
              className="group flex min-h-[44px] items-start justify-between gap-3 py-3.5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="min-w-0">
                <div className="text-[14px] font-semibold text-[#f5f2f6]">
                  {item.title}
                </div>
                <p className="mt-1 text-[13px] leading-relaxed text-[#b7b0bc]">
                  {item.body}
                </p>
                <p className="mt-1.5 text-[12px] text-[#a9a4ae]">{item.where}</p>
              </div>
              <ChevronRight
                size={18}
                className="mt-0.5 shrink-0 text-[#d9b2ff] transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  )
}

export default function NewsPage() {
  const featured = getFeaturedNews()
  const history = getNewsHistory()

  useEffect(() => {
    markNewsSeen()
  }, [])

  return (
    <section className="flex w-full flex-col gap-5">
      <PageHeader
        title="Novedades"
        subtitle="Entérate de lo nuevo en Ghost Finance y descubre todo lo que puedes hacer."
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_332px] lg:items-start">
        <div className="contents min-w-0 lg:flex lg:flex-col lg:gap-5">
          <div className="order-1 min-w-0 lg:order-none">
            {featured ? <FeaturedCard item={featured} /> : null}
          </div>

          <div className="order-3 flex min-w-0 flex-col gap-3 lg:order-none">
            <SectionBar
              title="Historial"
              action={
                <span className="text-[12px] font-medium text-[#a9a4ae]">
                  {history.length === 1
                    ? '1 novedad'
                    : `${history.length} novedades`}
                </span>
              }
            />
            <ul className="divide-y divide-[#2d2a2e] overflow-hidden rounded-[12px] border border-[#2d2a2e] bg-[#191919]">
              {history.map((item) => (
                <HistoryRow key={item.id} item={item} />
              ))}
            </ul>
          </div>
        </div>

        <div className="order-2 min-w-0 lg:order-none">
          <BasicsPanel />
        </div>
      </div>
    </section>
  )
}
