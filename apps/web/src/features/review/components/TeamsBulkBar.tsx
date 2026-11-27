import { useId, useState } from 'react'
import { Check, Clock, Undo2, X } from 'lucide-react'
import type { DecisionOutcome } from '@hr-event/contracts'
import { McButton } from '@/shared/components/ui/mc-button'
import { McTextarea } from '@/shared/components/ui/mc-textarea'
import { toast } from '@/shared/components/ui/mc-sonner'
import { useCan } from '@/shared/hooks/use-can'
import { toReviewError } from '../api/mappers'
import { useDecideBulkMutation, useReopenMutation } from '../api/mutations'
import type { TeamDecisionSummary } from './TeamDecision'

// The API decides at most this many people per request (ReviewBulkMaxItems), so a long selection goes in chunks.
const CHUNK = 100
const NOTE_MAX = 500

export interface TeamsBulkTeam {
  id: string
  name: string
  /** The members nobody decided yet: only they are decided, so a decision made before is never overwritten. */
  waiting: { id: string; name: string }[]
  /** The members already decided, for sending the ticked teams back to review. */
  answered: { id: string; name: string }[]
}

interface TeamsBulkBarProps {
  eventId: string
  readOnly?: boolean
  /** The ticked teams. */
  teams: TeamsBulkTeam[]
  /** One call per team that had people decided, with the note, so the route can add it to that team's notes. */
  onDecided: (teamId: string, summary: TeamDecisionSummary) => void
  onDone: () => void
}

// Several teams at once: the same decision and note for every undecided member of the ticked teams. Each team still
// gets its own decisions and its own note, and the teams that are not ticked are never touched.
export function TeamsBulkBar({
  eventId,
  readOnly = false,
  teams,
  onDecided,
  onDone,
}: TeamsBulkBarProps) {
  const canDecide = useCan('events.review', 'events.create')
  const decideBulk = useDecideBulkMutation(eventId)
  const reopenMutation = useReopenMutation(eventId)
  const [note, setNote] = useState('')
  const [error, setError] = useState<string>()
  const noteId = useId()
  const people = teams.flatMap((team) =>
    team.waiting.map((member) => ({ ...member, teamId: team.id })),
  )

  const answered = teams.flatMap((team) =>
    team.answered.map((member) => ({ ...member, teamId: team.id })),
  )

  if (readOnly || !canDecide) {
    return null
  }

  // Sends every decided member of the ticked teams back to review, with the same note.
  async function reopenAll() {
    const trimmed = note.trim()
    setError(undefined)
    const okByTeam = new Map<string, string[]>()
    let failed = 0
    try {
      for (let start = 0; start < answered.length; start += CHUNK) {
        const chunk = answered.slice(start, start + CHUNK)
        const response = await reopenMutation.mutateAsync({
          items: chunk.map(({ id }) => ({
            eventPersonId: id,
            reason: trimmed === '' ? null : trimmed,
          })),
        })
        chunk.forEach((person, index) => {
          if (response.results[index]?.ok) {
            okByTeam.set(person.teamId, [
              ...(okByTeam.get(person.teamId) ?? []),
              person.name,
            ])
          } else {
            failed += 1
          }
        })
      }
    } catch (failure) {
      setError(toReviewError(failure).message)
    }
    for (const [teamId, names] of okByTeam) {
      onDecided(teamId, {
        outcome: 'reopened',
        note: trimmed,
        names,
        scope: 'team',
      })
    }
    const done = [...okByTeam.values()].reduce(
      (n, names) => n + names.length,
      0,
    )
    if (done > 0) {
      setNote('')
      toast.success(
        `${done} people in ${okByTeam.size} teams are back in review.`,
      )
      onDone()
    }
    if (failed > 0) {
      setError(`${failed} could not be sent back. Try them again.`)
    }
  }

  async function decide(outcome: DecisionOutcome) {
    const trimmed = note.trim()
    if (outcome === 'rejected' && trimmed === '') {
      setError('Write why before rejecting.')
      return
    }
    if (trimmed.length > NOTE_MAX) {
      setError(`Keep the note under ${NOTE_MAX} characters.`)
      return
    }
    setError(undefined)
    const okByTeam = new Map<string, string[]>()
    let failed = 0
    try {
      for (let start = 0; start < people.length; start += CHUNK) {
        const chunk = people.slice(start, start + CHUNK)
        const response = await decideBulk.mutateAsync({
          items: chunk.map(({ id }) => ({
            eventPersonId: id,
            outcome,
            reason: trimmed === '' ? null : trimmed,
          })),
        })
        response.results.forEach((result, index) => {
          const person = chunk[index]
          if (!person) {
            return
          }
          if (result.ok) {
            okByTeam.set(person.teamId, [
              ...(okByTeam.get(person.teamId) ?? []),
              person.name,
            ])
          } else {
            failed += 1
          }
        })
      }
    } catch (failure) {
      setError(toReviewError(failure).message)
    }
    for (const [teamId, names] of okByTeam) {
      onDecided(teamId, { outcome, note: trimmed, names, scope: 'team' })
    }
    const done = [...okByTeam.values()].reduce(
      (n, names) => n + names.length,
      0,
    )
    if (done > 0) {
      setNote('')
      toast.success(`${done} people in ${okByTeam.size} teams are ${outcome}.`)
      onDone()
    }
    if (failed > 0) {
      setError(`${failed} could not be decided. Try them again.`)
    }
  }

  const label = (word: string) =>
    `${word} ${teams.length} ${teams.length === 1 ? 'team' : 'teams'} (${people.length})`

  return (
    <div className="flex flex-col gap-2 rounded-md border border-primary/40 bg-primary/5 p-3">
      <label htmlFor={noteId} className="paragraph-sm font-medium">
        {teams.length} {teams.length === 1 ? 'team' : 'teams'} ticked,{' '}
        {people.length} undecided {people.length === 1 ? 'person' : 'people'}.
        Note for these decisions (added to each team’s notes)
      </label>
      <McTextarea
        id={noteId}
        value={note}
        rows={2}
        maxLength={NOTE_MAX}
        onChange={(event) => setNote(event.target.value)}
      />
      {error && (
        <p role="alert" className="paragraph-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <McButton
          icon="leading"
          iconDefinition={<Check aria-hidden="true" />}
          isLoading={decideBulk.isPending}
          disabled={people.length === 0}
          onClick={() => void decide('accepted')}
          className="min-h-11"
        >
          {label('Accept')}
        </McButton>
        <McButton
          variant="secondary"
          icon="leading"
          iconDefinition={<Clock aria-hidden="true" />}
          disabled={people.length === 0 || decideBulk.isPending}
          onClick={() => void decide('waitlisted')}
          className="min-h-11"
        >
          {label('Waitlist')}
        </McButton>
        <McButton
          variant="secondary"
          icon="leading"
          iconDefinition={<X aria-hidden="true" />}
          disabled={people.length === 0 || decideBulk.isPending}
          onClick={() => void decide('rejected')}
          className="min-h-11"
        >
          {label('Reject')}
        </McButton>
        {answered.length > 0 && (
          <McButton
            variant="tertiary"
            icon="leading"
            iconDefinition={<Undo2 aria-hidden="true" />}
            disabled={reopenMutation.isPending || decideBulk.isPending}
            onClick={() => void reopenAll()}
            className="min-h-11"
          >
            {label('Send back to review').replace(
              ` (${people.length})`,
              ` (${answered.length})`,
            )}
          </McButton>
        )}
      </div>
    </div>
  )
}
