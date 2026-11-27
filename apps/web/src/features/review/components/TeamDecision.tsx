import { createContext, useContext, useEffect, useId, useState } from 'react'
import type { ReactNode } from 'react'
import { Check, Clock, Undo2, X } from 'lucide-react'
import type { DecisionOutcome } from '@hr-event/contracts'
import { McButton } from '@/shared/components/ui/mc-button'
import { McInput } from '@/shared/components/ui/mc-input'
import { toast } from '@/shared/components/ui/mc-sonner'
import { useCan } from '@/shared/hooks/use-can'
import { cn } from '@/shared/lib/utils'
import { toBulkSummary, toReviewError } from '../api/mappers'
import { useDecideBulkMutation, useReopenMutation } from '../api/mutations'

// Same limit as the API's decision reason, so a too long note is caught before a request.
const NOTE_MAX = 500

const OUTCOME_WORDS: Record<
  DecisionOutcome,
  { past: string; action: string; icon: ReactNode }
> = {
  accepted: {
    past: 'accepted',
    action: 'Accept',
    icon: <Check aria-hidden="true" />,
  },
  waitlisted: {
    past: 'waitlisted',
    action: 'Waitlist',
    icon: <Clock aria-hidden="true" />,
  },
  rejected: {
    past: 'rejected',
    action: 'Reject',
    icon: <X aria-hidden="true" />,
  },
}

/** What a decision did, so the route can leave a team note saying who decided what and why. */
export interface TeamDecisionSummary {
  /** `reopened` is a person sent back to review. */
  outcome: DecisionOutcome | 'reopened'
  note: string
  names: string[]
  /** Whether it was the whole team's waiting members or one member. */
  scope: 'team' | 'member'
}

export interface TeamDecisionMember {
  id: string
  name: string
  /** True once the person was accepted, waitlisted, rejected or checked in: a team decision skips them. */
  decided: boolean
}

interface TeamDecisionContextValue {
  note: string
  setNote: (note: string) => void
  error: string | undefined
  pending: boolean
  disabled: boolean
  decide: (
    members: { id: string; name: string }[],
    outcome: DecisionOutcome,
    scope: 'team' | 'member',
  ) => Promise<void>
  /** Sends people back to review: whatever they were decided as, they wait for a decision again. */
  reopen: (
    members: { id: string; name: string }[],
    scope: 'team' | 'member',
  ) => Promise<void>
}

const TeamDecisionContext = createContext<TeamDecisionContextValue | null>(null)

function useTeamDecision(): TeamDecisionContextValue {
  const value = useContext(TeamDecisionContext)
  if (value === null) {
    throw new Error('Team decision buttons need a TeamDecisionScope')
  }
  return value
}

interface TeamDecisionScopeProps {
  eventId: string
  /** The team's event is archived: the API refuses every decision. */
  readOnly?: boolean
  /** Called after at least one person was decided, with the note HR wrote. */
  onDecided?: (summary: TeamDecisionSummary) => void
  children: ReactNode
}

// One team's review: the note HR writes is kept with every decision made here (it is the decision's reason) and the
// route turns it into a team note, so the next reviewer sees who accepted whom and why.
export function TeamDecisionScope({
  eventId,
  readOnly = false,
  onDecided,
  children,
}: TeamDecisionScopeProps) {
  const canDecide = useCan('events.review', 'events.create')
  const decideBulk = useDecideBulkMutation(eventId)
  const reopenMutation = useReopenMutation(eventId)
  const [note, setNote] = useState('')
  const [error, setError] = useState<string>()

  async function decide(
    members: { id: string; name: string }[],
    outcome: DecisionOutcome,
    scope: 'team' | 'member',
  ) {
    const trimmed = note.trim()
    if (members.length === 0) {
      return
    }
    if (outcome === 'rejected' && trimmed === '') {
      setError('Write why before rejecting.')
      return
    }
    if (trimmed.length > NOTE_MAX) {
      setError(`Keep the note under ${NOTE_MAX} characters.`)
      return
    }
    setError(undefined)
    const request = {
      items: members.map(({ id }) => ({
        eventPersonId: id,
        outcome,
        reason: trimmed === '' ? null : trimmed,
      })),
    }
    try {
      const response = await decideBulk.mutateAsync(request)
      const summary = toBulkSummary(
        request,
        response,
        Object.fromEntries(members.map(({ id, name }) => [id, name])),
      )
      const done = summary.items.filter((item) => item.ok)
      const words = OUTCOME_WORDS[outcome].past
      if (done.length > 0) {
        setNote('')
        toast.success(
          done.length === 1
            ? `${done[0]?.name ?? 'The person'} is ${words}.`
            : `${done.length} people are ${words}.`,
        )
        onDecided?.({
          outcome,
          note: trimmed,
          names: done.map((item) => item.name),
          scope,
        })
      }
      const failed = summary.items.find((item) => !item.ok)
      if (failed) {
        setError(`${failed.name}: ${failed.error ?? 'The decision failed.'}`)
      }
    } catch (failure) {
      setError(toReviewError(failure).message)
    }
  }

  async function reopen(
    members: { id: string; name: string }[],
    scope: 'team' | 'member',
  ) {
    const trimmed = note.trim()
    if (members.length === 0) {
      return
    }
    if (trimmed.length > NOTE_MAX) {
      setError(`Keep the note under ${NOTE_MAX} characters.`)
      return
    }
    setError(undefined)
    try {
      const response = await reopenMutation.mutateAsync({
        items: members.map(({ id }) => ({
          eventPersonId: id,
          reason: trimmed === '' ? null : trimmed,
        })),
      })
      const done = members.filter((_, index) => response.results[index]?.ok)
      if (done.length > 0) {
        setNote('')
        toast.success(
          done.length === 1
            ? `${done[0]?.name ?? 'The person'} is back in review.`
            : `${done.length} people are back in review.`,
        )
        onDecided?.({
          outcome: 'reopened',
          note: trimmed,
          names: done.map((member) => member.name),
          scope,
        })
      }
      if (done.length < members.length) {
        setError('Some people could not be sent back. Try them again.')
      }
    } catch (failure) {
      setError(toReviewError(failure).message)
    }
  }

  return (
    <TeamDecisionContext.Provider
      value={{
        note,
        setNote,
        error,
        pending: decideBulk.isPending || reopenMutation.isPending,
        disabled: readOnly || !canDecide,
        decide,
        reopen,
      }}
    >
      {children}
    </TeamDecisionContext.Provider>
  )
}

// The decision for the whole team: one click accepts, waitlists or rejects everyone who is not decided yet, with the
// note written above. People already decided are left alone, so a team decision never overwrites an exception.
export function TeamDecisionBar({
  members,
  shortcuts = false,
}: {
  members: TeamDecisionMember[]
  /** A accepts and W waitlists the team while no field has focus. Only one bar on screen should turn this on. */
  shortcuts?: boolean
}) {
  const { note, setNote, error, pending, disabled, decide, reopen } =
    useTeamDecision()
  const noteId = useId()
  const errorId = useId()
  const waiting = members.filter((member) => !member.decided)
  const answered = members.filter((member) => member.decided)

  useEffect(() => {
    if (!shortcuts || disabled || waiting.length === 0 || pending) {
      return
    }
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null
      if (
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        target?.closest('input, textarea, select, button, [contenteditable]')
      ) {
        return
      }
      if (event.key === 'a') {
        void decide(waiting, 'accepted', 'team')
      } else if (event.key === 'w') {
        void decide(waiting, 'waitlisted', 'team')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (disabled) {
    return null
  }
  return (
    <div className="flex flex-col gap-3">
      <label htmlFor={noteId} className="sr-only">
        Note for this decision, kept with it and added to the team’s timeline
      </label>
      <McInput
        id={noteId}
        value={note}
        maxLength={NOTE_MAX}
        placeholder="Note for this decision, added to the team’s timeline (needed to reject)"
        aria-describedby={error ? errorId : undefined}
        aria-invalid={error ? true : undefined}
        onChange={(event) => setNote(event.target.value)}
      />
      {error && (
        <p id={errorId} role="alert" className="paragraph-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {waiting.length === 0 && (
          <p className="paragraph-sm text-muted-foreground">
            Everyone in this team is decided.
          </p>
        )}
        {waiting.length > 0 && (
          <>
            <McButton
              icon="leading"
              iconDefinition={OUTCOME_WORDS.accepted.icon}
              isLoading={pending}
              onClick={() => void decide(waiting, 'accepted', 'team')}
              className="min-h-11"
            >
              Accept team ({waiting.length})
              <kbd className="paragraph-xs ml-1 hidden rounded border border-current/40 px-1 opacity-80 lg:inline">
                A
              </kbd>
            </McButton>
            <McButton
              variant="secondary"
              icon="leading"
              iconDefinition={OUTCOME_WORDS.waitlisted.icon}
              disabled={pending}
              onClick={() => void decide(waiting, 'waitlisted', 'team')}
              className="min-h-11"
            >
              Waitlist team
              <kbd className="paragraph-xs ml-1 hidden rounded border border-current/40 px-1 opacity-70 lg:inline">
                W
              </kbd>
            </McButton>
            <McButton
              variant="secondary"
              icon="leading"
              iconDefinition={OUTCOME_WORDS.rejected.icon}
              disabled={pending}
              onClick={() => void decide(waiting, 'rejected', 'team')}
              className="min-h-11 text-destructive"
            >
              Reject team
            </McButton>
          </>
        )}
        {answered.length > 0 && (
          <McButton
            variant="tertiary"
            icon="leading"
            iconDefinition={<Undo2 aria-hidden="true" />}
            disabled={pending}
            onClick={() => void reopen(answered, 'team')}
            className="ml-auto min-h-11"
          >
            Send{' '}
            {answered.length === members.length
              ? 'team'
              : `${answered.length} decided`}{' '}
            back to review
          </McButton>
        )}
      </div>
    </div>
  )
}

// The exception for one member: decides only them, with the same note, whatever the rest of the team got.
export function MemberDecisionButtons({
  member,
}: {
  /** `status` is where they stand now: that button is marked and off, every other one changes the decision. */
  member: { id: string; name: string; status?: string }
}) {
  const { pending, disabled, decide, reopen } = useTeamDecision()
  if (disabled) {
    return null
  }
  // Checked in counts as accepted.
  const current = member.status === 'attended' ? 'accepted' : member.status
  return (
    <>
      <div className="inline-flex divide-x divide-border overflow-hidden rounded-lg border border-border bg-muted/40">
        {(['accepted', 'waitlisted', 'rejected'] as const).map((outcome) => (
          <McButton
            key={outcome}
            variant="tertiary"
            size="sm"
            disabled={pending || current === outcome}
            aria-pressed={current === outcome}
            aria-label={`${OUTCOME_WORDS[outcome].action} ${member.name}`}
            onClick={() => void decide([member], outcome, 'member')}
            className={cn(
              'min-h-11 rounded-none text-muted-foreground sm:min-h-9',
              current === outcome &&
                'font-semibold text-white opacity-100 disabled:opacity-100',
              current === outcome && outcome === 'accepted' && 'bg-primary',
              current === outcome && outcome === 'waitlisted' && 'bg-amber-600',
              current === outcome && outcome === 'rejected' && 'bg-destructive',
            )}
          >
            {OUTCOME_WORDS[outcome].action}
          </McButton>
        ))}
      </div>
      {current !== undefined && current !== 'review' && (
        <McButton
          variant="tertiary"
          size="sm"
          icon="leading"
          iconDefinition={<Undo2 aria-hidden="true" />}
          disabled={pending}
          aria-label={`Send ${member.name} back to review`}
          onClick={() => void reopen([member], 'member')}
          className="min-h-11 rounded-lg border border-dashed border-muted-foreground/60 font-semibold sm:min-h-9"
        >
          Back to review
        </McButton>
      )}
    </>
  )
}
