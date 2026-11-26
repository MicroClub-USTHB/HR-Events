import {
  CalendarDays,
  Mail,
  MessagesSquare,
  Table,
  Users,
  Workflow,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { Reveal } from './Reveal'
import { McCard } from '@/shared/components/ui/mc-card'

interface Feature {
  icon: ReactNode
  title: string
  text: string
}

// One card per area of the dashboard (scope S2-S6, S9, S11, S12, S14). Nothing here describes phase 2 or later.
const features: Feature[] = [
  {
    icon: <CalendarDays />,
    title: 'Events and phases',
    text: 'Dates, location and description, and where each event stands, from ideation to registrations.',
  },
  {
    icon: <Users />,
    title: 'People and teams',
    text: 'One profile per person across events: participants, staff, jury, mentors, guests, sponsors. Participant teams and the event staff with their department.',
  },
  {
    icon: <Workflow />,
    title: 'Workflows',
    text: 'The stages each type of person goes through, started from a default and adjusted for each event.',
  },
  {
    icon: <Table />,
    title: 'Responses',
    text: 'Every submission in one table you can search and filter. Answers stay visible only to the members allowed to read them.',
  },
  {
    icon: <Mail />,
    title: 'Emails',
    text: 'Preview who will receive it, send with a click, follow each delivery and resend only what failed.',
  },
  {
    icon: <MessagesSquare />,
    title: 'Discord, when you want it',
    text: "Set up the event's channels and roles from a layout template, and its scheduled event, all through MCID.",
  },
]

export function LandingFeatures() {
  return (
    <section
      aria-labelledby="features-title"
      className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-20"
    >
      <Reveal className="flex max-w-2xl flex-col gap-2">
        <p className="paragraph-sm font-semibold text-primary">Features</p>
        <h2
          id="features-title"
          className="header-sm text-balance text-foreground"
        >
          Everything one event needs
        </h2>
        <p className="paragraph-md text-muted-foreground">
          Each area of the dashboard opens with its own permission, so every
          member sees the part of the event they work on.
        </p>
      </Reveal>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((feature, index) => (
          <li key={feature.title} className="flex">
            <Reveal delay={(index % 3) * 100} className="flex w-full">
              <McCard className="gap-3 p-5 shadow-sm transition-[translate,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                <span className="flex size-10 items-center justify-center rounded-lg bg-muted text-primary [&_svg]:size-5">
                  {feature.icon}
                </span>
                <h3 className="paragraph-lg font-semibold text-foreground">
                  {feature.title}
                </h3>
                <p className="paragraph-sm text-muted-foreground">
                  {feature.text}
                </p>
              </McCard>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  )
}
