const SkeletonTable = () => (
  <div className="w-full overflow-hidden bg-[#191919]">
    <div className="hidden border-b border-[#343034] p-4 md:block">
      <div className="flex animate-pulse justify-between gap-4">
        <div className="h-4 w-24 rounded bg-[#242424]" />
        <div className="h-4 w-16 rounded bg-[#242424]" />
        <div className="h-4 w-20 rounded bg-[#242424]" />
      </div>
    </div>

    <div className="divide-y divide-[#343034]">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={`skeleton-row-${index}`} className="animate-pulse p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="h-3.5 w-3.5 shrink-0 rounded bg-[#242424]" />
              <div className="h-4 w-28 rounded bg-[#242424]" />
            </div>
            <div className="h-6 w-16 rounded-md bg-[#242424]" />
            <div className="h-4 w-20 rounded bg-[#242424]" />
          </div>
        </div>
      ))}
    </div>

    <div className="border-t border-[#343034] p-4">
      <div className="flex animate-pulse flex-col gap-2 sm:flex-row sm:justify-between">
        <div className="h-4 w-40 rounded bg-[#242424]" />
        <div className="h-4 w-36 rounded bg-[#242424]" />
      </div>
    </div>
  </div>
)

export default SkeletonTable
