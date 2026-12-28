export default function SkeletonCategory() {
  return (
    <>
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={`skeleton-${index}`}
          className="flex animate-pulse flex-col gap-[10px] rounded-[12px] border border-[#343034] bg-[#191919] p-[20px]"
        >
          <div className="flex items-center gap-[10px]">
            <div className="h-[13px] w-[13px] shrink-0 rounded-full bg-[#242424]" />
            <div className="h-4 w-2/3 rounded bg-[#242424]" />
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="h-6 w-16 rounded-[8px] bg-[#242424]" />
            <div className="flex items-center gap-[7px]">
              <div className="h-[38px] w-[38px] rounded-[8px] bg-[#242424]" />
              <div className="h-[38px] w-[38px] rounded-[8px] bg-[#242424]" />
            </div>
          </div>
        </div>
      ))}
    </>
  )
}
