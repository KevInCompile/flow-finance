export default function SkeletonResume() {
  return (
    <div className="w-full animate-pulse space-y-4">
      <div className="h-4 w-28 rounded-md bg-[#242424]" />
      <div className="h-10 w-48 rounded-md bg-[#242424] md:h-12" />
      <div className="flex gap-2">
        <div className="h-6 w-28 rounded-md bg-[#242424]" />
        <div className="h-6 w-28 rounded-md bg-[#242424]" />
      </div>
      <div className="space-y-2 border-t border-[#343034] pt-4">
        <div className="flex justify-between">
          <div className="h-3 w-24 rounded bg-[#242424]" />
          <div className="h-3 w-20 rounded bg-[#242424]" />
        </div>
        <div className="flex justify-between">
          <div className="h-3 w-20 rounded bg-[#242424]" />
          <div className="h-3 w-16 rounded bg-[#242424]" />
        </div>
      </div>
    </div>
  )
}
