export default function PageHeader({
  title,
  subtitle,
}: {
  title: string
  subtitle: string
}) {
  return (
    <header className="flex flex-col gap-[7px]">
      <h1 className="text-[30px] font-bold leading-[1.14] tracking-[-0.03em] text-[#f5f2f6] lg:text-[36px]">
        {title}
      </h1>
      <p className="text-[14px] text-[#b7b0bc] lg:text-[15px]">{subtitle}</p>
    </header>
  )
}
