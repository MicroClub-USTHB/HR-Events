import {
  CalendarCheck,
  ClipboardCheck,
  Inbox,
  LayoutDashboard,
  Mail,
  QrCode,
  TriangleAlert,
  Users,
  UsersRound,
  Workflow,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { BrandMark } from './BrandMark'
import { StatePill } from './StatePill'
import type { StateTone } from './StatePill'
import { McBadge } from '@/shared/components/ui/mc-badge'
import { cn } from '@/shared/lib/utils'

export type DemoScreen = 'overview' | 'people' | 'workflows' | 'checkin'

const nav: { screen?: DemoScreen; label: string; icon: ReactNode }[] = [
  { screen: 'overview', label: 'Overview', icon: <LayoutDashboard /> },
  { screen: 'people', label: 'People', icon: <Users /> },
  { label: 'Teams', icon: <UsersRound /> },
  { label: 'Responses', icon: <Inbox /> },
  { label: 'Review', icon: <ClipboardCheck /> },
  { label: 'Emails', icon: <Mail /> },
  { screen: 'checkin', label: 'Check-in', icon: <QrCode /> },
  { screen: 'workflows', label: 'Workflows', icon: <Workflow /> },
]

const titles: Record<DemoScreen, string> = {
  overview: 'Overview',
  people: 'People',
  workflows: 'Workflows',
  checkin: 'Check-in',
}

// Made-up people of the example event.
const people: {
  name: string
  email: string
  type: string
  team?: string
  stage: string
  tone: StateTone
}[] = [
  {
    name: 'Yasmine Belkacem',
    email: 'yasmine.b@example.com',
    type: 'participant',
    team: 'Null Pointers',
    stage: 'Accepted',
    tone: 'success',
  },
  {
    name: 'Karim Ouali',
    email: 'karim.o@example.com',
    type: 'participant',
    team: 'Byte Me',
    stage: 'In review',
    tone: 'neutral',
  },
  {
    name: 'Lina Haddad',
    email: 'lina.h@example.com',
    type: 'staff',
    stage: 'Accepted',
    tone: 'success',
  },
  {
    name: 'Amine Cherif',
    email: 'amine.c@example.com',
    type: 'participant',
    team: 'Null Pointers',
    stage: 'Waitlisted',
    tone: 'warning',
  },
  {
    name: 'Sara Mansouri',
    email: 'sara.m@example.com',
    type: 'jury',
    stage: 'Checked in',
    tone: 'info',
  },
]

const stages = [
  { name: 'Registered', kind: 'intake' },
  { name: 'Screening', kind: 'review' },
  { name: 'Accepted', kind: 'accepted' },
  { name: 'Waitlisted', kind: 'waitlisted' },
  { name: 'Checked in', kind: 'attended' },
]

const initials = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)

interface LandingDemoProps {
  screen: DemoScreen
  className?: string
}

/**
 * A still picture of one dashboard screen inside an app window, for the landing tour. Made-up data, no
 * controls: it is decorative (aria-hidden), and the tour describes each screen in words beside it.
 */
export function LandingDemo({ screen, className }: LandingDemoProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'overflow-hidden rounded-xl border border-border bg-background shadow-2xl ring-1 ring-foreground/5 select-none',
        className,
      )}
    >
      {/* Window bar */}
      <div className="flex items-center gap-3 border-b border-border bg-card px-4 py-2.5">
        <div className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-muted-foreground/30" />
          <span className="size-2.5 rounded-full bg-muted-foreground/30" />
          <span className="size-2.5 rounded-full bg-muted-foreground/30" />
        </div>
        <span className="paragraph-xs truncate rounded-md bg-muted px-3 py-1 text-muted-foreground">
          MC-HR / MICRO HACK 3.0 / {titles[screen]}
        </span>
      </div>

      <div className="flex min-h-[22rem]">
        {/* Sidebar */}
        <div className="hidden w-48 shrink-0 flex-col gap-3 border-r border-sidebar-border bg-sidebar p-3 text-sidebar-foreground md:flex">
          <div className="flex items-center gap-2 px-1">
            <BrandMark className="size-5 text-sidebar-primary" />
            <span className="font-display text-sm font-extrabold">MC-HR</span>
          </div>
          <div className="frame-corners rounded-md bg-card px-2.5 py-2">
            <p className="paragraph-xs text-muted-foreground">Event</p>
            <p className="paragraph-sm truncate font-semibold text-foreground">
              MICRO HACK 3.0
            </p>
          </div>
          <ul className="flex flex-col gap-0.5">
            {nav.map((item) => (
              <li
                key={item.label}
                className={cn(
                  'paragraph-xs relative flex items-center gap-2 rounded-md px-2 py-1.5 [&_svg]:size-3.5',
                  item.screen === screen &&
                    'bg-card font-semibold shadow-xs before:absolute before:inset-y-1 before:left-0 before:w-0.5 before:rounded-full before:bg-sidebar-primary [&_svg]:text-sidebar-primary',
                )}
              >
                {item.icon}
                {item.label}
              </li>
            ))}
          </ul>
        </div>

        {/* Content */}
        <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 sm:p-5">
          <div className="flex flex-col gap-0.5">
            <p className="paragraph-xs font-semibold tracking-wide text-muted-foreground uppercase">
              MICRO HACK 3.0
            </p>
            <p className="paragraph-lg font-semibold text-foreground">
              {titles[screen]}
            </p>
          </div>
          {screen === 'overview' && <OverviewScreen />}
          {screen === 'people' && <PeopleScreen />}
          {screen === 'workflows' && <WorkflowsScreen />}
          {screen === 'checkin' && <CheckinScreen />}
        </div>
      </div>
    </div>
  )
}

function OverviewScreen() {
  const tiles = [
    { label: 'People', value: '148', icon: <Users /> },
    { label: 'Accepted', value: '74', icon: <CalendarCheck /> },
    { label: 'Checked in', value: '51', icon: <QrCode /> },
  ]
  const attention = [
    '12 submissions wait for a review',
    '3 acceptance emails failed',
    'The registration form closes in 2 days',
  ]
  return (
    <>
      <div className="grid grid-cols-3 gap-3">
        {tiles.map((tile) => (
          <div
            key={tile.label}
            className="flex flex-col gap-1 rounded-lg border border-border bg-card p-3"
          >
            <span className="paragraph-xs flex items-center gap-1.5 text-muted-foreground [&_svg]:size-3.5 [&_svg]:text-foreground">
              {tile.icon}
              {tile.label}
            </span>
            <span className="font-display text-2xl font-extrabold text-foreground tabular-nums">
              {tile.value}
            </span>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-3">
        <p className="paragraph-sm font-semibold text-foreground">
          Needs attention
        </p>
        <ul className="flex flex-col gap-1.5">
          {attention.map((item) => (
            <li
              key={item}
              className="paragraph-xs flex items-center gap-2 text-foreground"
            >
              <TriangleAlert className="size-3.5 shrink-0 text-warning" />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}

function PeopleScreen() {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <table className="w-full text-left">
        <thead className="paragraph-xs bg-muted text-muted-foreground">
          <tr>
            <th className="px-3 py-2 font-medium">Name</th>
            <th className="hidden px-3 py-2 font-medium sm:table-cell">Type</th>
            <th className="hidden px-3 py-2 font-medium lg:table-cell">Team</th>
            <th className="px-3 py-2 font-medium">Stage</th>
          </tr>
        </thead>
        <tbody>
          {people.map((person, index) => (
            <tr
              key={person.email}
              className={cn(
                'border-t border-border',
                index === 0 && 'bg-muted',
              )}
            >
              <td className="relative px-3 py-2">
                {index === 0 && (
                  <span className="absolute inset-y-0 left-0 w-[3px] bg-highlight" />
                )}
                <div className="flex items-center gap-2">
                  <span className="paragraph-xs flex size-7 shrink-0 items-center justify-center rounded-full bg-landing-ink font-semibold text-white">
                    {initials(person.name)}
                  </span>
                  <div className="flex min-w-0 flex-col">
                    <span className="paragraph-xs truncate font-semibold text-foreground">
                      {person.name}
                    </span>
                    <span className="paragraph-xs truncate text-muted-foreground">
                      {person.email}
                    </span>
                  </div>
                </div>
              </td>
              <td className="hidden px-3 py-2 sm:table-cell">
                <McBadge variant="outline">{person.type}</McBadge>
              </td>
              <td className="paragraph-xs hidden px-3 py-2 text-foreground lg:table-cell">
                {person.team ?? '—'}
              </td>
              <td className="px-3 py-2">
                <StatePill tone={person.tone}>{person.stage}</StatePill>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function WorkflowsScreen() {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3">
        <div className="flex flex-col">
          <span className="paragraph-sm font-semibold text-foreground">
            Participants
          </span>
          <span className="paragraph-xs text-muted-foreground">
            For participant · 5 stages
          </span>
        </div>
        <ol className="flex flex-col gap-1.5">
          {stages.map((stage, index) => (
            <li
              key={stage.name}
              className="paragraph-xs flex items-center gap-2 rounded-md border border-border px-2 py-1.5"
            >
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-landing-ink font-semibold text-white tabular-nums">
                {index + 1}
              </span>
              <span className="font-medium text-foreground">{stage.name}</span>
              <span className="ms-auto text-muted-foreground">
                {stage.kind}
              </span>
            </li>
          ))}
        </ol>
      </div>
      <div className="flex items-center justify-between rounded-lg border border-border bg-card p-3">
        <div className="flex flex-col">
          <span className="paragraph-sm font-semibold text-foreground">
            Staff
          </span>
          <span className="paragraph-xs text-muted-foreground">
            For staff · 3 stages
          </span>
        </div>
        <span className="paragraph-xs text-muted-foreground">Folded</span>
      </div>
    </div>
  )
}

function CheckinScreen() {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-border bg-card p-4">
        <div className="frame-corners flex size-28 items-center justify-center rounded-md">
          <QrCode className="size-16 text-foreground" />
        </div>
        <span className="paragraph-xs text-muted-foreground">
          Point the camera at a code
        </span>
      </div>
      <div className="flex flex-col gap-3 rounded-lg border border-success/40 bg-success/5 p-4">
        <span className="paragraph-sm flex items-center gap-2 font-semibold text-foreground">
          <span className="flex size-6 items-center justify-center rounded-full bg-success/15">
            <CalendarCheck className="size-3.5 text-success" />
          </span>
          Checked in
        </span>
        <span className="font-display text-xl leading-tight font-extrabold text-foreground">
          Yasmine Belkacem
        </span>
        <div className="flex flex-wrap gap-1.5">
          <McBadge variant="outline">participant</McBadge>
          <McBadge variant="outline">Null Pointers</McBadge>
        </div>
        <span className="paragraph-xs text-muted-foreground">
          51 of 74 accepted people are in
        </span>
      </div>
    </div>
  )
}
