import HeroCta from './HeroCta'

export default function Hero() {
  return (
    <section className="flex flex-col items-center gap-[15px] px-5 pb-7 pt-11 text-center lg:gap-[18px] lg:pb-9 lg:pt-16">
      <div className="rounded-md border border-[#c58bff] bg-[#281e2e] px-[9px] py-1 text-[11px] font-semibold leading-[1.5]">
        <span className="bg-gradient-to-r from-[#c58bff] via-[#f5a5cf] to-[#a2baff] bg-clip-text text-transparent">
          Beta AI ✨
        </span>
      </div>

      <h1 className="bg-gradient-to-r from-primary via-[#e1a881] to-brand bg-clip-text text-[clamp(36px,11.8vw,46px)] font-bold leading-[1.09] tracking-[-0.04em] text-transparent sm:text-[64px] lg:text-[100px]">
        Ghost Finance
      </h1>

      <p className="text-[23px] font-semibold leading-[1.5] text-foreground lg:text-[30px] lg:leading-[1.09] lg:tracking-[-0.04em]">
        Tu dinero, más claro.
      </p>
      <p className="max-w-[328px] text-[15px] leading-[1.5] text-muted-foreground lg:max-w-[530px] lg:text-[17px]">
        Organiza tus cuentas, registra tus gastos y ahorra para lo que importa.
        Todo en un solo lugar.
      </p>
      <p className="max-w-[335px] text-xs font-medium leading-[1.5] text-[#c6b8cf] lg:max-w-[540px] lg:text-[13px]">
        Consejos con IA en beta. Actívalos con tu propia clave de API.
      </p>

      <HeroCta />
    </section>
  )
}
