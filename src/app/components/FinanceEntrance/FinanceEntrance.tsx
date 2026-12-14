import './entrance.css'

export default function FinanceEntrance({ leaving }: { leaving: boolean }) {
  return (
    <div className={leaving ? 'entrance entrance-out' : 'entrance'} role="status" aria-label="Cargando">
      <img className="loader-ghost" src="/mascot/cat-sneak.svg" alt="" />
    </div>
  )
}
