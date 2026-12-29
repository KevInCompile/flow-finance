export default function Loading() {
  return (
    <section
      className="flex flex-col gap-[18px] xl:gap-6"
      aria-busy="true"
      aria-label="Cargando movimientos por revisar"
    >
      <div className="flex flex-col gap-3">
        <div className="h-9 w-56 max-w-full animate-pulse rounded-[8px] bg-[#242424]" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded-[6px] bg-[#242424]" />
      </div>
      <div className="h-[28px] w-40 animate-pulse rounded-[6px] bg-[#242424]" />
      <div className="h-[220px] animate-pulse rounded-[12px] border border-[#2d2a2e] bg-[#191919]" />
    </section>
  )
}
