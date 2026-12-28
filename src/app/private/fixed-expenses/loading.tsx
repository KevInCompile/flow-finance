export default function Loading() {
  return (
    <section className="flex flex-col gap-[18px] lg:gap-6" aria-busy="true" aria-label="Cargando">
      <div className="flex flex-col gap-3">
        <div className="h-9 w-56 max-w-full animate-pulse rounded-[8px] bg-[#242424]" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded-[6px] bg-[#242424]" />
      </div>
      <div className="h-[52px] animate-pulse rounded-[12px] bg-[#191919]" />
      <div className="grid grid-cols-1 gap-2 lg:grid-cols-3 lg:gap-4">
        <div className="h-[92px] animate-pulse rounded-[12px] border border-[#2d2a2e] bg-[#191919]" />
        <div className="grid grid-cols-2 gap-2 lg:contents">
          <div className="h-[80px] animate-pulse rounded-[12px] border border-[#2d2a2e] bg-[#191919] lg:h-[92px]" />
          <div className="h-[80px] animate-pulse rounded-[12px] border border-[#2d2a2e] bg-[#191919] lg:h-[92px]" />
        </div>
      </div>
      <div className="h-[52px] animate-pulse rounded-[12px] border border-[#2d2a2e] bg-[#191919]" />
      <div className="h-[220px] animate-pulse rounded-[12px] border border-[#2d2a2e] bg-[#191919]" />
    </section>
  )
}
