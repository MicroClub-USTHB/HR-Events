import { createFileRoute } from '@tanstack/react-router'
import { Footer } from '@/shared/components/common/Footer'
import { Header } from '@/shared/components/common/Header'
import { LandingAccess } from '@/shared/components/common/LandingAccess'
import { LandingFeatures } from '@/shared/components/common/LandingFeatures'
import { LandingFlow } from '@/shared/components/common/LandingFlow'
import { LandingHero } from '@/shared/components/common/LandingHero'
import { LandingTour } from '@/shared/components/common/LandingTour'

export const Route = createFileRoute('/')({ component: Landing })

function Landing() {
  return (
    // The landing sits on its own surface: white in light mode, black in dark mode (the dashboard keeps the page background).
    // `landing-greys` puts the surfaces on neutral greys; blue marks actions, focus and the brand.
    <div className="landing-greys min-h-dvh bg-landing text-foreground">
      <Header />
      <main id="main-content">
        <LandingHero />
        <LandingFlow />
        <LandingTour />
        <LandingFeatures />
        <LandingAccess />
      </main>
      <Footer />
    </div>
  )
}
