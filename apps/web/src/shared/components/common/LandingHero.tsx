import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { BrandMark } from './BrandMark'
import { LandingPreview } from './LandingPreview'
import { buttonVariants } from '@/shared/components/ui/mc-button'
import { cn } from '@/shared/lib/utils'

// The first screen of the landing page: what MC-HR is, who it is for, and the way in.
export function LandingHero() {
  return (
    // A faded grid on the plain page behind the first screen, and two soft grey glows that lift the headline and the
    // example card off it. `isolate` keeps these layers (-z-10) inside the section and below the content.
    <section
      aria-labelledby="landing-title"
      className="relative isolate overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="bg-grid pointer-events-none absolute inset-0 -z-10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-16 left-[-6rem] -z-10 size-[28rem] rounded-full bg-glow blur-3xl sm:left-[2%]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-24 right-[4%] -z-10 hidden size-[26rem] rounded-full bg-glow-accent blur-3xl lg:block"
      />
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-14 pb-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:pt-24">
        <div className="flex flex-col items-start gap-6">
          <p className="paragraph-sm inline-flex animate-rise items-center gap-2 rounded-full border border-border bg-card px-3 py-1 font-medium text-foreground">
            <BrandMark className="size-4 text-primary" />
            Micro Club · HR
          </p>
          <h1
            id="landing-title"
            className="header-md sm:header-lg lg:header-xl max-w-[18ch] animate-rise font-extrabold text-balance text-foreground [animation-delay:60ms]"
          >
            Every event,{' '}
            <span className="bg-linear-to-r from-primary to-highlight bg-clip-text text-transparent">
              from registration to check-in.
            </span>
          </h1>
          <p className="paragraph-md sm:paragraph-lg max-w-[56ch] animate-rise text-muted-foreground [animation-delay:120ms]">
            MC-HR is the staff tool Micro Club HR uses to run its events:
            publish the forms, review who signs up, send the emails and check
            people in at the door, all in one place.
          </p>
          <div className="flex animate-rise flex-wrap gap-3 [animation-delay:180ms]">
            <Link
              to="/login"
              className={cn(
                buttonVariants({ variant: 'primary', size: 'lg' }),
                'min-h-11 gap-2',
              )}
            >
              Sign in with Micro Club
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <a
              href="#how-it-works"
              className={cn(
                buttonVariants({ variant: 'secondary', size: 'lg' }),
                'min-h-11',
              )}
            >
              See how it works
            </a>
          </div>
          <p className="paragraph-sm animate-rise text-muted-foreground [animation-delay:240ms]">
            For Micro Club members with an HR or event role. Participants never
            need an account.
          </p>
        </div>
        <LandingPreview />
      </div>
    </section>
  )
}
