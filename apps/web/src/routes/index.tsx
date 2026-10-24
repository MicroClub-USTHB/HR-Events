import { createFileRoute } from '@tanstack/react-router'
import { Footer } from '@/shared/components/common/Footer'
import { Header } from '@/shared/components/common/Header'
import { LandingHero } from '@/shared/components/common/LandingHero'

export const Route = createFileRoute('/')({ component: Landing })

function Landing() {
  return (
    <>
      <Header />
      <main id="main-content">
        <LandingHero />
      </main>
      <Footer />
    </>
  )
}
