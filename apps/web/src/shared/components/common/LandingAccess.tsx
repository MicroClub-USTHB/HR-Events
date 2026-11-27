import { Link } from '@tanstack/react-router'
import { ArrowRight, Globe, KeyRound, ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { Reveal } from './Reveal'
import { buttonVariants } from '@/shared/components/ui/mc-button'
import { cn } from '@/shared/lib/utils'

interface Point {
  icon: ReactNode
  title: string
  text: string
}

// How access works (scope S1): MCID sign-in, a permission per area, no participant accounts.
const points: Point[] = [
  {
    icon: <KeyRound />,
    title: 'Sign in with Micro Club',
    text: 'Your Micro Club account is your login. There is no separate password to manage.',
  },
  {
    icon: <ShieldCheck />,
    title: 'Access by role',
    text: 'Each area needs its own permission: a check-in volunteer cannot open the responses.',
  },
  {
    icon: <Globe />,
    title: 'No accounts for participants',
    text: 'Participants only fill in a public form. Everything else stays with the staff.',
  },
]

// The closing section, centred over a soft blue glow and a grid that sits behind the content only: the way in, then how
// access works.
// Blue only on the sign-in button and the icons.
export function LandingAccess() {
  return (
    <section
      aria-labelledby="access-title"
      className="relative isolate overflow-hidden border-t border-border px-4 py-24"
    >
      <div
        aria-hidden="true"
        className="bg-grid grid-fade-center pointer-events-none absolute inset-0 -z-10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -z-10 h-[26rem] w-[44rem] max-w-full -translate-x-1/2 -translate-y-1/2 rounded-full bg-glow-blue blur-3xl"
      />

      <div className="mx-auto flex max-w-6xl flex-col gap-12">
        <Reveal className="flex flex-col items-center gap-6 text-center">
          <div className="flex max-w-2xl flex-col items-center gap-3">
            <h2
              id="access-title"
              className="header-md sm:header-lg font-extrabold text-balance text-foreground"
            >
              Built on MCID, for the club&apos;s staff
            </h2>
            <p className="paragraph-md sm:paragraph-lg text-muted-foreground">
              MC-HR is open to Micro Club members who work on events. Sign in
              with your club account to open the dashboard.
            </p>
          </div>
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
        </Reveal>

        <ul className="grid gap-6 sm:grid-cols-3">
          {points.map((point, index) => (
            <li key={point.title} className="flex">
              <Reveal
                delay={index * 100}
                className="flex w-full flex-col items-center gap-2 text-center"
              >
                <span
                  className="flex size-10 items-center justify-center rounded-lg border border-border bg-card text-primary shadow-xs [&_svg]:size-5"
                  aria-hidden="true"
                >
                  {point.icon}
                </span>
                <h3 className="paragraph-md font-semibold text-foreground">
                  {point.title}
                </h3>
                <p className="paragraph-sm max-w-[32ch] text-muted-foreground">
                  {point.text}
                </p>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
