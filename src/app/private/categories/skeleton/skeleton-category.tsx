export default function SkeletonCategory() {
  return (
    <>
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={`skeleton-${index}`}
          className="flex animate-pulse items-center gap-3 rounded-[12px] border border-border bg-card p-4"
        >
          <div className="h-10 w-10 shrink-0 rounded-full bg-secondary" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-3/4 rounded bg-secondary" />
            <div className="h-3 w-16 rounded bg-secondary" />
          </div>
          <div className="h-11 w-11 rounded-md bg-secondary" />
        </div>
      ))}
    </>
  )
}
