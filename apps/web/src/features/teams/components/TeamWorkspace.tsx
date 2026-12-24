import {
  Archive,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Pencil,
  Search,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { McBadge } from '@/shared/components/ui/mc-badge'
import { McButton } from '@/shared/components/ui/mc-button'
import { McCheckbox } from '@/shared/components/ui/mc-checkbox'
import { McInput } from '@/shared/components/ui/mc-input'
import { cn } from '@/shared/lib/utils'
import { decidedTeams, filterTeams, QUEUE_FILTER_LABELS } from '../lib/queue'
import type { QueueFilter, TeamProgress } from '../lib/queue'
import type { Team } from '../types'

interface TeamWorkspaceProps {
  teams: Team[]
  editable: boolean
  progress?: Record<string, TeamProgress>
  /** The open team's content: its decision buttons, members and notes. `next` goes to the following team. */
  detail: (teamId: string, tools: { next: () => void }) => ReactNode
  /** The team's review timeline: a column of its own on a wide screen, under the members otherwise. */
  aside?: (teamId: string) => ReactNode
  /** Shown while teams are ticked, to decide them all at once. Filled by the route. */
  bulkBar?: (selectedIds: string[], clear: () => void) => ReactNode
  /** Shown at the top of the queue (the New team button). */
  toolbar?: ReactNode
  onEdit: (team: Team) => void
  onArchive: (team: Team) => void
  /** Lists a team a registrant named on the registration form. */
  onApprove: (team: Team) => void
  /** The team whose approval is being sent, to show the button busy. */
  approvingId?: string
}

// The review workspace: the queue of teams on the left (search, filters, progress), the open team on the right.
// One team is worked at a time, so the decision buttons, the members and the notes are always in the same place, and
// J / K (or the arrows) walk the queue without the mouse. On a phone the two panes are two screens.
// Whether the screen is wide enough for the third column. Unknown (no matchMedia, as in tests) counts as narrow.
function useWide() {
  const query = '(min-width: 1280px)'
  const [wide, setWide] = useState(
    () =>
      typeof window.matchMedia === 'function' &&
      window.matchMedia(query).matches,
  )
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') {
      return
    }
    const media = window.matchMedia(query)
    const onChange = () => setWide(media.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])
  return wide
}

export function TeamWorkspace({
  teams,
  editable,
  progress,
  detail,
  aside,
  bulkBar,
  toolbar,
  onEdit,
  onArchive,
  onApprove,
  approvingId,
}: TeamWorkspaceProps) {
  const [search, setSearch] = useState('')
  // Until the member counts are known the queue shows everyone; then it starts on the teams that need a decision.
  const [chosenFilter, setChosenFilter] = useState<QueueFilter>()
  const filter = chosenFilter ?? (progress ? 'waiting' : 'all')
  const [selectedId, setSelectedId] = useState<string>()
  const [phoneShowsTeam, setPhoneShowsTeam] = useState(false)
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set())
  const wide = useWide()
  // The approve button leaves once the team is approved; focus then goes to the team's heading.
  const openHeadingRef = useRef<HTMLHeadingElement>(null)
  const approvingFocus = useRef<string>(undefined)

  const visible = filterTeams(teams, progress, search, filter)
  const open = teams.find((team) => team.id === selectedId) ?? visible[0]
  const openIndex = open ? visible.findIndex((team) => team.id === open.id) : -1
  const counter = progress ? decidedTeams(teams, progress) : undefined
  useEffect(() => {
    if (open?.approved && approvingFocus.current === open.id) {
      approvingFocus.current = undefined
      openHeadingRef.current?.focus()
    }
  }, [open?.id, open?.approved])
  const tickedIds = teams
    .filter((team) => ticked.has(team.id))
    .map((team) => team.id)

  function select(teamId: string | undefined) {
    if (teamId !== undefined) {
      setSelectedId(teamId)
      setPhoneShowsTeam(true)
    }
  }

  function step(by: -1 | 1) {
    select(visible[openIndex + by]?.id)
  }

  function toggleTicked(teamId: string) {
    setTicked((current) => {
      const next = new Set(current)
      if (!next.delete(teamId)) {
        next.add(teamId)
      }
      return next
    })
  }

  // J / right arrow: next team. K / left arrow: previous. Not while typing in a field.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null
      if (
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        target?.closest('input, textarea, select, [contenteditable]')
      ) {
        return
      }
      if (event.key === 'j' || event.key === 'ArrowRight') {
        step(1)
      } else if (event.key === 'k' || event.key === 'ArrowLeft') {
        step(-1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="grid min-h-[32rem] gap-4 lg:h-[calc(100dvh-11rem)] lg:grid-cols-[19rem_minmax(0,1fr)] xl:grid-cols-[19rem_minmax(0,1fr)_21rem]">
      <aside
        aria-label="Teams"
        className={cn(
          'min-h-0 flex-col overflow-hidden rounded-lg border border-border bg-card',
          phoneShowsTeam ? 'hidden lg:flex' : 'flex',
        )}
      >
        <div className="flex flex-col gap-3 border-b border-border p-3">
          {toolbar}
          {counter && counter.withMembers > 0 && (
            <div className="flex flex-col gap-1.5">
              <p className="paragraph-sm text-muted-foreground">
                <span className="font-medium text-foreground">
                  {counter.done} of {counter.withMembers}
                </span>{' '}
                teams fully decided
              </p>
              <progress
                className="h-1.5 w-full overflow-hidden rounded-full [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary"
                aria-label="Teams fully decided"
                max={counter.withMembers}
                value={counter.done}
              />
            </div>
          )}
          <McInput
            type="search"
            aria-label="Search teams"
            placeholder="Search teams"
            addonStart={<Search aria-hidden="true" />}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {progress && (
            <fieldset className="flex flex-wrap gap-1 border-0 p-0">
              <legend className="sr-only">Show</legend>
              {(Object.keys(QUEUE_FILTER_LABELS) as QueueFilter[]).map(
                (option) => (
                  <McButton
                    key={option}
                    variant="tertiary"
                    size="sm"
                    aria-pressed={filter === option}
                    onClick={() => setChosenFilter(option)}
                    className={cn(
                      'min-h-11 sm:min-h-9',
                      filter === option && 'bg-primary/10 text-primary',
                    )}
                  >
                    {QUEUE_FILTER_LABELS[option]}
                  </McButton>
                ),
              )}
            </fieldset>
          )}
        </div>
        {visible.length === 0 ? (
          <p className="paragraph-sm p-4 text-muted-foreground">
            No team matches.
          </p>
        ) : (
          <ul className="min-h-0 flex-1 overflow-y-auto">
            {visible.map((team) => {
              const stats = progress?.[team.id]
              const toDecide = stats ? stats.total - stats.decided : 0
              return (
                <li
                  key={team.id}
                  className={cn(
                    'flex items-stretch border-b border-border last:border-b-0',
                    open?.id === team.id &&
                      'bg-primary/5 shadow-[inset_3px_0_0_var(--color-primary)]',
                  )}
                >
                  {bulkBar && (
                    <div className="flex items-center pl-3">
                      <McCheckbox
                        aria-label={`Select ${team.name}`}
                        checked={ticked.has(team.id)}
                        onCheckedChange={() => toggleTicked(team.id)}
                      />
                    </div>
                  )}
                  <button
                    type="button"
                    aria-current={open?.id === team.id ? 'true' : undefined}
                    onClick={() => select(team.id)}
                    className="flex min-h-14 min-w-0 flex-1 items-center justify-between gap-2 px-3 py-2 text-left outline-none hover:bg-primary/5 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
                  >
                    <span className="flex min-w-0 flex-col">
                      <span className="paragraph-sm truncate font-medium text-foreground">
                        {team.name}
                      </span>
                      {!team.approved && (
                        <McBadge
                          variant="outline"
                          size="sm"
                          className="mt-1 w-fit"
                        >
                          Not on the form
                        </McBadge>
                      )}
                      {stats && stats.total > 0 && (
                        <>
                          <span className="paragraph-xs text-muted-foreground">
                            {stats.decided} of {stats.total} decided
                          </span>
                          <span
                            aria-hidden="true"
                            className="mt-1.5 flex max-w-40 gap-0.5"
                          >
                            {(
                              [
                                ['accepted', stats.accepted, 'bg-primary'],
                                [
                                  'waitlisted',
                                  stats.waitlisted,
                                  'bg-amber-500',
                                ],
                                ['rejected', stats.rejected, 'bg-destructive'],
                                [
                                  'waiting',
                                  stats.total - stats.decided,
                                  'bg-muted',
                                ],
                              ] as const
                            ).map(([kind, count, fill]) => (
                              <i
                                key={kind}
                                style={{ flex: count }}
                                className={cn('h-1 rounded-full', fill)}
                              />
                            ))}
                          </span>
                        </>
                      )}
                    </span>
                    {stats && stats.total > 0 && (
                      <McBadge
                        variant={toDecide === 0 ? 'primary' : 'outline'}
                        size="sm"
                      >
                        {toDecide === 0 ? 'Done' : `${toDecide} to decide`}
                      </McBadge>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </aside>

      <section
        aria-label={open ? `Team ${open.name}` : 'Team'}
        className={cn(
          'min-h-0 flex-col overflow-y-auto rounded-lg border border-border bg-card',
          phoneShowsTeam ? 'flex' : 'hidden lg:flex',
        )}
      >
        {tickedIds.length > 0 && bulkBar ? (
          <div className="flex flex-col gap-4 p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="header-xs text-foreground">
                {tickedIds.length} {tickedIds.length === 1 ? 'team' : 'teams'}{' '}
                selected
              </h2>
              <McButton
                variant="tertiary"
                size="sm"
                onClick={() => setTicked(new Set())}
                className="min-h-11 sm:min-h-9"
              >
                Clear selection
              </McButton>
            </div>
            {bulkBar(tickedIds, () => setTicked(new Set()))}
            <ul className="flex flex-wrap gap-1.5">
              {teams
                .filter((team) => ticked.has(team.id))
                .map((team) => (
                  <li key={team.id}>
                    <McBadge variant="secondary" size="md">
                      {team.name}
                    </McBadge>
                  </li>
                ))}
            </ul>
          </div>
        ) : open ? (
          <div className="flex flex-col gap-4 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex min-w-0 items-start gap-2">
                <McButton
                  variant="tertiary"
                  size="sm"
                  icon="only"
                  iconDefinition={<ArrowLeft aria-hidden="true" />}
                  aria-label="Back to the teams"
                  onClick={() => setPhoneShowsTeam(false)}
                  className="min-h-11 min-w-11 lg:hidden"
                />
                <div className="flex min-w-0 flex-col">
                  <h2
                    ref={openHeadingRef}
                    tabIndex={-1}
                    className="header-sm break-words text-foreground outline-none"
                  >
                    {open.name}
                  </h2>
                  {open.description && (
                    <p className="paragraph-sm break-words whitespace-pre-line text-muted-foreground">
                      {open.description}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <span className="paragraph-xs mr-1 hidden text-muted-foreground sm:inline">
                  {openIndex + 1} of {visible.length} · J / K
                </span>
                <McButton
                  variant="tertiary"
                  size="sm"
                  icon="only"
                  iconDefinition={<ChevronUp aria-hidden="true" />}
                  aria-label="Previous team"
                  disabled={openIndex <= 0}
                  onClick={() => step(-1)}
                  className="min-h-11 min-w-11 sm:min-h-9 sm:min-w-9"
                />
                <McButton
                  variant="tertiary"
                  size="sm"
                  icon="only"
                  iconDefinition={<ChevronDown aria-hidden="true" />}
                  aria-label="Next team"
                  disabled={openIndex < 0 || openIndex >= visible.length - 1}
                  onClick={() => step(1)}
                  className="min-h-11 min-w-11 sm:min-h-9 sm:min-w-9"
                />
                {editable && (
                  <>
                    <McButton
                      variant="tertiary"
                      size="sm"
                      icon="only"
                      iconDefinition={<Pencil aria-hidden="true" />}
                      aria-label={`Edit ${open.name}`}
                      onClick={() => onEdit(open)}
                      className="min-h-11 min-w-11 sm:min-h-9 sm:min-w-9"
                    />
                    <McButton
                      variant="tertiary"
                      size="sm"
                      icon="only"
                      iconDefinition={<Archive aria-hidden="true" />}
                      aria-label={`Archive ${open.name}`}
                      onClick={() => onArchive(open)}
                      className="min-h-11 min-w-11 sm:min-h-9 sm:min-w-9"
                    />
                  </>
                )}
              </div>
            </div>
            {!open.approved && (
              <div className="flex flex-col items-start gap-3 rounded-lg border border-border bg-muted/40 p-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="paragraph-sm text-muted-foreground">
                  The registration form does not list this team yet: a
                  registrant named it. Teammates can still join it by typing its
                  name.
                </p>
                {editable && (
                  <McButton
                    variant="secondary"
                    size="sm"
                    isLoading={approvingId === open.id}
                    onClick={() => {
                      approvingFocus.current = open.id
                      onApprove(open)
                    }}
                    className="min-h-11 shrink-0 sm:min-h-9"
                  >
                    Show on the form
                  </McButton>
                )}
              </div>
            )}
            {/* Keyed by team, so a note typed for one team never follows to the next. */}
            <div key={open.id} className="flex flex-col gap-5">
              {detail(open.id, { next: () => step(1) })}
              {!wide && aside?.(open.id)}
            </div>
          </div>
        ) : (
          <p className="paragraph-sm p-6 text-muted-foreground">
            Pick a team to review.
          </p>
        )}
      </section>
      {wide && open && aside && tickedIds.length === 0 && (
        <aside
          aria-label="Review timeline"
          className="min-h-0 overflow-y-auto rounded-lg border border-border bg-card p-4"
        >
          <div key={open.id}>{aside(open.id)}</div>
        </aside>
      )}
    </div>
  )
}
