'use client'

import Devs from './components/Devs'
import AnimationSnow from './animations/Snow'
import Head from './components/Head/Head'
import Landing from './components/Landing/Landing'

export default function Home() {
  return (
    <div className="relative">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[48rem] bg-[radial-gradient(ellipse_90%_70%_at_85%_-10%,rgba(168,85,247,0.42),transparent_68%)]"
      />
      <div className="relative">
        <Head />
        <Landing />
        <Devs />
        <AnimationSnow />
      </div>
    </div>
  )
}
