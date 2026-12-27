import './entrance.css'

export default function FinanceEntrance({ leaving }: { leaving: boolean }) {
  return (
    <div
      className={leaving ? 'entrance entrance-out' : 'entrance'}
      role="status"
      aria-label="Cargando tu panel"
    >
      <img className="loader-ghost" src="/mascot/cat-peek.svg" width={76} height={76} alt="" />
      <p className="loader-copy">Cargando tu panel…</p>
    </div>
  )
}
