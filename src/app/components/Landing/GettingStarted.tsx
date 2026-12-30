const STEPS = [
  {
    title: 'Elige tu divisa',
    body: 'Selecciona COP u otra moneda al configurar tu panel.',
  },
  {
    title: 'Agrega tus cuentas',
    body: 'Crea las cuentas que usas y clasifica tus movimientos.',
  },
  {
    title: 'Planea lo que viene',
    body: 'Anota tus gastos fijos o crea una meta de ahorro.',
  },
]

export default function GettingStarted() {
  return (
    <section
      aria-labelledby="landing-start"
      className="px-5 pb-[38px] lg:pb-14"
    >
      <div className="mx-auto flex w-full max-w-[1088px] flex-col gap-4 rounded-[15px] border border-[#44344e] bg-[#211b27] px-4 py-5 lg:gap-[22px] lg:p-[25px]">
        <div className="flex flex-col gap-[5px]">
          <p className="text-xs font-semibold leading-[17px] text-brand-bright">
            PARA EMPEZAR
          </p>
          <h2
            id="landing-start"
            className="text-[26px] font-bold leading-9 text-foreground lg:text-[34px] lg:leading-[39px]"
          >
            Organiza tu primer mes
          </h2>
        </div>

        <ol
          aria-labelledby="landing-start"
          className="grid grid-cols-[minmax(0,1fr)] gap-[9px] lg:grid-cols-3 lg:gap-3"
        >
          {STEPS.map(({ title, body }, index) => (
            <li
              key={title}
              className="flex items-start gap-[9px] rounded-[9px] border border-[#3f3544] bg-card px-3 py-[11px] lg:min-h-[90px]"
            >
              <span
                className="rounded-[6px] bg-accent px-2 py-1 text-[11px] font-semibold leading-[15px] text-accent-foreground"
                aria-hidden="true"
              >
                {`0${index + 1}`}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
                <p className="text-sm font-semibold text-foreground">{title}</p>
                <p className="text-[13px] leading-[18px] text-muted-foreground">
                  {body}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
