import './mascot.css'

export default function GhostMascot({
  className = '',
  motion = 'still',
}: {
  className?: string
  motion?: 'still' | 'enter' | 'pass'
}) {
  const motionClass = motion === 'still' ? '' : `ghost-mascot-${motion}`
  return <img src="/mascot/ghost-welcome.svg" alt="" className={`ghost-mascot ${motionClass} ${className}`} />
}
