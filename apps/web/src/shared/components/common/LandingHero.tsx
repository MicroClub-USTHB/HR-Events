import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { CadreMark } from './CadreMark'
import { buttonVariants } from '@/shared/components/ui/mc-button'
import { cn } from '@/shared/lib/utils'

export function LandingHero() {
  return (
    <section className="mx-auto flex min-h-[calc(100dvh-10rem)] max-w-6xl flex-col justify-center gap-6 px-4 py-16">
      <CadreMark className="size-16 animate-rise text-primary" />
      <h1 className="header-md lg:header-xl max-w-[16ch] animate-rise font-extrabold tracking-tight text-balance text-foreground [animation-delay:60ms]">
        The people behind every event.
      </h1>
      <p className="paragraph-md sm:paragraph-lg max-w-[56ch] animate-rise text-muted-foreground [animation-delay:120ms]">
        cadre is where Micro Club HR manages the people of each event:
        participants, staff and sponsors, their teams, and every stage from
        registration to the day itself.
      </p>
      <div className="animate-rise [animation-delay:180ms]">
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
      </div>
    </section>
  )
}
