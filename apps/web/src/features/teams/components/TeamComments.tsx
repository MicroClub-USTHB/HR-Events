import { Trash2 } from 'lucide-react'
import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
import { McTextarea } from '@/shared/components/ui/mc-textarea'
import { toast } from '@/shared/components/ui/mc-sonner'
import { useCan } from '@/shared/hooks/use-can'
import { formatDateTime } from '@/shared/lib/date'
import { cn } from '@/shared/lib/utils'
import { toTeamError } from '../api/mappers'
import { useAddTeamComment, useDeleteTeamComment } from '../api/mutations'
import { useTeamComments } from '../api/queries'

// Same limit as the API (apps/api team.constant.ts), so a too long note is caught before a request.
const COMMENT_MAX = 1000

// A decision note the review screens write ("Accepted: Amine, Lina. Note: strong team"): shown with its verb in bold
// and a dot that says what was decided, so the notes read as a timeline of the team's review.
const DECISION_NOTE =
  /^(Accepted|Waitlisted|Rejected|Back to review): ([\s\S]*)$/
const DECISION_DOT = {
  Accepted: 'bg-primary',
  Waitlisted: 'bg-amber-500',
  Rejected: 'bg-destructive',
  'Back to review': 'bg-muted-foreground',
} as const

interface TeamCommentsProps {
  teamId: string
  teamName: string
  /** Cosmetic: the API refuses writes on an archived event. */
  readOnly?: boolean
}

// The internal notes on a team (scope S6): who wrote what, oldest first, and a box to add one.
// Only members who may review or manage events see them; the API refuses everyone else.
export function TeamComments({
  teamId,
  teamName,
  readOnly = false,
}: TeamCommentsProps) {
  const canRead = useCan('events.create', 'events.review')
  const canDelete = useCan('events.create')
  const comments = useTeamComments(teamId)
  const addComment = useAddTeamComment(teamId)
  const deleteComment = useDeleteTeamComment(teamId)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState<string>()
  const headingId = useId()

  if (!canRead) {
    return null
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const body = draft.trim()
    if (body === '') {
      setError('Write a note first.')
      return
    }
    setError(undefined)
    addComment.mutate(body, {
      onSuccess: () => {
        setDraft('')
        toast.success('The note is added.')
      },
      onError: (failure) => setError(toTeamError(failure).message),
    })
  }

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-3 border-t border-border pt-4"
    >
      <h3 id={headingId} className="paragraph-sm font-semibold text-foreground">
        Notes on {teamName}
      </h3>

      {comments.data === undefined ? (
        comments.isError ? (
          <div className="flex flex-col items-start gap-3">
            <McAlert
              variant="destructive"
              title="The notes could not be loaded"
              description={toTeamError(comments.error).message}
            />
            <McButton
              variant="secondary"
              isLoading={comments.isFetching}
              onClick={() => void comments.refetch()}
              className="min-h-11"
            >
              Retry
            </McButton>
          </div>
        ) : (
          <McSkeleton
            rectangle
            height={56}
            className="w-full"
            aria-busy="true"
            aria-label="Loading the notes"
          />
        )
      ) : comments.data.length === 0 ? (
        <p className="paragraph-sm text-muted-foreground">No notes yet.</p>
      ) : (
        <ol
          aria-label="Notes"
          className="ml-1.5 flex flex-col border-l border-border"
        >
          {comments.data.map((comment) => {
            const decision = DECISION_NOTE.exec(comment.body)
            return (
              <li
                key={comment.id}
                className="relative flex flex-col gap-1 pb-5 pl-5 last:pb-1"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute top-1.5 -left-[5px] size-2.5 rounded-full ring-4 ring-card',
                    decision
                      ? DECISION_DOT[decision[1] as keyof typeof DECISION_DOT]
                      : 'bg-muted-foreground/50',
                  )}
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="paragraph-xs text-muted-foreground">
                    <span className="font-medium text-foreground">
                      {comment.authorName}
                    </span>
                    {' · '}
                    <time dateTime={comment.createdAt.toISOString()}>
                      {formatDateTime(comment.createdAt)}
                    </time>
                  </p>
                  {canDelete && !readOnly && (
                    <McButton
                      variant="tertiary"
                      size="sm"
                      icon="only"
                      iconDefinition={<Trash2 aria-hidden="true" />}
                      aria-label={`Delete the note by ${comment.authorName}`}
                      isLoading={
                        deleteComment.isPending &&
                        deleteComment.variables === comment.id
                      }
                      onClick={() =>
                        deleteComment.mutate(comment.id, {
                          onError: (failure) =>
                            toast.error(toTeamError(failure).message),
                        })
                      }
                      className="min-h-11 min-w-11 sm:min-h-8 sm:min-w-8"
                    />
                  )}
                </div>
                {/* Plain text, never HTML: line breaks are kept by CSS. */}
                <p className="paragraph-sm break-words whitespace-pre-line text-foreground">
                  {decision ? (
                    <>
                      <span className="font-semibold">{decision[1]}</span>{' '}
                      {decision[2]}
                    </>
                  ) : (
                    comment.body
                  )}
                </p>
              </li>
            )
          })}
        </ol>
      )}

      {!readOnly && (
        <form noValidate onSubmit={submit} className="flex flex-col gap-2">
          <McTextarea
            name="note"
            aria-label="Add a note"
            placeholder="Add a note for the next reviewer…"
            rows={2}
            maxLength={COMMENT_MAX}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            error={error}
          />
          <McButton
            type="submit"
            size="sm"
            isLoading={addComment.isPending}
            className="min-h-11 self-end sm:min-h-9"
          >
            Add note
          </McButton>
        </form>
      )}
    </section>
  )
}
