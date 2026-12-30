import Head from '@/app/components/Head/Head'
import FeatureTour from './FeatureTour'
import GettingStarted from './GettingStarted'
import Hero from './Hero'
import LandingFooter from './LandingFooter'
import PanelPreview from './PanelPreview'
import UsageExamples from './UsageExamples'

export default function HomePage() {
  return (
    <>
      <Head />
      <main className="w-full animate-fade-in">
        <Hero />
        <PanelPreview />
        <FeatureTour />
        <UsageExamples />
        <GettingStarted />
      </main>
      <LandingFooter />
    </>
  )
}
