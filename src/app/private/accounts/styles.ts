export const focusRing = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

export const cardClass = 'min-w-0 rounded-[12px] border border-border bg-card text-foreground'

export const primaryButton = `inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70 ${focusRing}`

export const secondaryButton = `inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-border bg-secondary px-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary/80 disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`

export const iconButton = `inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground ${focusRing}`

export const fieldClass = `h-12 w-full min-w-0 rounded-md border border-input bg-card px-3 text-foreground ${focusRing}`

export const labelClass = 'text-sm text-muted-foreground'

export const dialogClass =
  'grid-cols-[minmax(0,1fr)] [&>button:last-child]:right-2 [&>button:last-child]:top-2 [&>button:last-child]:flex [&>button:last-child]:h-11 [&>button:last-child]:w-11 [&>button:last-child]:items-center [&>button:last-child]:justify-center [&>button:last-child]:rounded-md [&>button:last-child]:text-foreground [&>button:last-child]:opacity-100'

export const dialogTitleClass = 'pr-10 text-left text-xl font-semibold text-foreground'
