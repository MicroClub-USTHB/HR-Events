import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { buttonVariants } from '@/shared/components/ui/mc-button'
import { cn } from '@/shared/lib/utils'

export function LandingHero() {
  return (
    <section className="relative mx-auto flex min-h-[calc(100dvh-10rem)] max-w-4xl flex-col items-center justify-center gap-6 px-4 py-16 text-center">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(50%_45%_at_50%_40%,color-mix(in_srgb,var(--primary)_16%,transparent),transparent_70%)]"
      />
      <h1 className="header-md animate-rise text-balance font-extrabold text-foreground sm:header-lg lg:header-xl">
        Run every Micro Club event, from first idea to last check-in.
      </h1>
      <p className="paragraph-md sm:paragraph-lg max-w-[56ch] animate-rise text-foreground/75 [animation-delay:90ms]">
        Open registrations, review applications, email the people you accept and
        scan them in on the day. One place for HR, reviewers and volunteers.
      </p>
      <div className="flex animate-rise flex-col items-center gap-3 [animation-delay:180ms]">
        <Link
          to="/login"
          className={cn(
            buttonVariants({ variant: 'primary', size: 'lg' }),
            'gap-2',
          )}
        >
          Sign in with Micro Club
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
        <p className="paragraph-sm text-foreground/75">
          For club staff only. Participants never need an account.
        </p>
      </div>
    </section>
  )
}
