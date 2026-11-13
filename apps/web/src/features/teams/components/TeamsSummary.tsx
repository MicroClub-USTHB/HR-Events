import { ArrowRight } from 'lucide-react'
import { useId } from 'react'
import { McButton } from '@/shared/components/ui/mc-button'
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
import { useTeams } from '../api/queries'

interface TeamsSummaryProps {
  eventId: string
  /** Opens the Teams tab. */
  onOpen: () => void
}

// The teams at a glance on the event's overview, with the way to the Teams tab.
export function TeamsSummary({ eventId, onOpen }: TeamsSummaryProps) {
  const teams = useTeams(eventId)
  const headingId = useId()

  return (
    <section className="flex flex-col gap-3" aria-labelledby={headingId}>
      <h2 id={headingId} className="header-xs text-foreground">
        Teams
      </h2>
      {teams.data === undefined ? (
        teams.isError ? (
          <p className="paragraph-sm text-muted-foreground">
            The teams could not be loaded. Open the Teams tab to retry.
          </p>
        ) : (
          <>
            <output className="sr-only">Loading the teams</output>
            <McSkeleton
              rectangle
              height={24}
              className="w-full max-w-80"
              aria-hidden="true"
            />
          </>
        )
      ) : teams.data.length === 0 ? (
        <p className="paragraph-sm text-muted-foreground">
          No teams yet; an event without teams works as one team.
        </p>
      ) : (
        <p className="paragraph-sm text-foreground">
          {teams.data.length}{' '}
          {teams.data.length === 1 ? 'participant team' : 'participant teams'}
        </p>
      )}
      <McButton
        variant="secondary"
        icon="trailing"
        iconDefinition={<ArrowRight aria-hidden="true" />}
        onClick={onOpen}
        className="min-h-11 self-start"
      >
        Manage teams
      </McButton>
    </section>
  )
}
