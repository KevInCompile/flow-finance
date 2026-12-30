import { getImageProps } from 'next/image'

const ALT =
  'Vista previa del panel de Ghost Finance con el balance de diciembre, ingresos, gastos y actividad del mes'

const WINDOW_CONTROLS = ['bg-[#b8666a]', 'bg-[#bfa065]', 'bg-[#699a7f]']

export default function PanelPreview() {
  const shared = { alt: ALT, priority: true, quality: 90 }
  const {
    props: { srcSet: desktopSrcSet, sizes: desktopSizes },
  } = getImageProps({
    ...shared,
    src: '/landing/panel-desktop.png',
    width: 1440,
    height: 1158,
    sizes: '1086px',
  })
  const { props: mobileProps } = getImageProps({
    ...shared,
    src: '/landing/panel-mobile.png',
    width: 780,
    height: 3338,
    sizes: '(min-width: 520px) 476px, calc(100vw - 44px)',
  })

  return (
    <section className="px-5" aria-label="Vista previa del panel">
      <div className="mx-auto w-full max-w-[480px] overflow-hidden rounded-lg border border-[#433846] bg-secondary p-px lg:max-w-[1088px]">
        <div className="flex min-h-[38px] items-center gap-2 px-3">
          {WINDOW_CONTROLS.map((color) => (
            <span
              key={color}
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${color}`}
              aria-hidden="true"
            />
          ))}
          <p className="min-w-0 flex-1 text-center text-[11px] font-medium leading-[1.5] text-muted-foreground">
            Vista previa · Panel financiero
          </p>
        </div>
        <div className="h-[540px] overflow-hidden lg:h-[580px]">
          <picture>
            <source
              media="(min-width: 1024px)"
              srcSet={desktopSrcSet}
              sizes={desktopSizes}
              width={1440}
              height={1158}
            />
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            <img {...mobileProps} className="h-auto w-full" />
          </picture>
        </div>
      </div>
    </section>
  )
}
