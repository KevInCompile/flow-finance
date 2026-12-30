import VersionBadge from './VersionBadge'

export default function LandingFooter() {
  return (
    <footer className="border-t border-border px-5">
      <div className="mx-auto flex min-h-[76px] w-full max-w-[1088px] items-center justify-between gap-4">
        <p className="text-[11px] font-medium leading-[1.5] text-muted-foreground lg:text-[13px]">
          Creado y diseñado por KevInCompile
        </p>
        <VersionBadge />
      </div>
    </footer>
  )
}
