import { X } from 'lucide-react'
import { useState } from 'react'
import type { RefObject } from 'react'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McBadge } from '@/shared/components/ui/mc-badge'
import { McButton } from '@/shared/components/ui/mc-button'
import {
  McDialog,
  McDialogClose,
  McDialogContent,
  McDialogHeader,
  McDialogTitle,
} from '@/shared/components/ui/mc-dialog'
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
import { toResponsesError } from '../api/mappers'
import { useSubmissionDetail } from '../api/queries'
import { NO_ANSWER, answerText } from '../lib/answers'
import { formatDateTime } from '@/shared/lib/date'
import { submissionLinkSelector } from '../lib/submission-link'
import type { SubmissionDetail } from '../types'

interface SubmissionDrawerProps {
  /** The form whose responses are listed; a submission of another form is not shown under it. */
  formId: string
  /** The open submission; undefined closes the drawer. */
  submissionId: string | undefined
  onClose: () => void
  /** Opens another submission of the same person, from the history. */
  onOpen: (submissionId: string) => void
  /** Where focus goes on close when the row is not on screen (a shared link, a filtered-out row). */
  fallbackFocus: RefObject<HTMLElement | null>
}

// One response with every answer and the person's other submissions, in a panel on the right.
// It is a Base UI dialog placed as a drawer (mc-drawer is vaul on Radix), so its content keeps dialog focus.
export function SubmissionDrawer({
  formId,
  submissionId,
  onClose,
  onOpen,
  fallbackFocus,
}: SubmissionDrawerProps) {
  // The last opened submission outlives the close, so the panel keeps its text during the exit animation.
  const [shownId, setShownId] = useState(submissionId)
  if (submissionId !== undefined && submissionId !== shownId) {
    setShownId(submissionId)
  }

  return (
    <McDialog
      open={submissionId !== undefined}
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
    >
      <McDialogContent
        showCloseButton={false}
        // Back to the row that opened it; it may be gone (a shared link, or filtered out).
        finalFocus={() =>
          (shownId &&
            document.querySelector<HTMLElement>(
              submissionLinkSelector(shownId),
            )) ||
          fallbackFocus.current ||
          true
        }
        className="top-0 right-0 left-auto h-dvh w-[min(32rem,100%)] translate-x-0 translate-y-0 content-start overflow-y-auto rounded-none rounded-l-lg pt-0 sm:min-h-0"
      >
        {/* Stays on screen while the content scrolls; at phone width it is the only way to close. */}
        <div className="sticky top-0 z-10 -mx-6 flex justify-end bg-popover px-2 pt-2">
          <McDialogClose
            render={
              <McButton
                variant="tertiary"
                size="sm"
                icon="only"
                iconDefinition={<X aria-hidden="true" />}
                aria-label="Close"
                className="min-h-11 min-w-11"
              />
            }
          />
        </div>
        {shownId !== undefined && (
          <SubmissionDetailPanel id={shownId} formId={formId} onOpen={onOpen} />
        )}
      </McDialogContent>
    </McDialog>
  )
}

function SubmissionDetailPanel({
  id,
  formId,
  onOpen,
}: {
  id: string
  formId: string
  onOpen: (submissionId: string) => void
}) {
  const detail = useSubmissionDetail(id)

  if (detail.data === undefined) {
    return detail.isError ? (
      <div className="flex flex-col items-start gap-3">
        <McAlert
          variant="destructive"
          title="The response could not be loaded"
          description={
            toResponsesError(detail.error, 'This response could not be read.')
              .message
          }
        />
        <McButton
          variant="secondary"
          isLoading={detail.isFetching}
          onClick={() => void detail.refetch()}
          className="min-h-11"
        >
          Try again
        </McButton>
      </div>
    ) : (
      <SubmissionDetailSkeleton />
    )
  }

  // A link may carry a submission of another form: it is not one of this form's responses.
  if (detail.data.formId !== formId) {
    return (
      <McAlert
        variant="destructive"
        title="This response is not in this form"
        description="The link points at a response to another form. Open it from that form's Responses tab."
      />
    )
  }

  return <SubmissionDetailBody submission={detail.data} onOpen={onOpen} />
}

function SubmissionDetailBody({
  submission,
  onOpen,
}: {
  submission: SubmissionDetail
  onOpen: (submissionId: string) => void
}) {
  const name =
    submission.person?.name ?? submission.submitterEmail ?? 'Unlinked response'
  const others = submission.history.filter((item) => item.id !== submission.id)
  const stages = [
    submission.eventPerson?.stageName,
    submission.eventPerson?.teamName,
  ].filter((value): value is string => Boolean(value))

  return (
    <div className="flex flex-col gap-5 pb-6">
      <McDialogHeader>
        <p className="paragraph-xs font-semibold tracking-wider text-muted-foreground uppercase">
          Response
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <McDialogTitle className="header-xs break-words text-foreground">
            {name}
          </McDialogTitle>
          {submission.isCurrent && <McBadge variant="primary">Current</McBadge>}
          {!submission.isCurrent && <McBadge>Older response</McBadge>}
          {submission.person === null && (
            <McBadge variant="destructive">Unlinked</McBadge>
          )}
        </div>
        <p className="paragraph-sm text-muted-foreground">
          Received{' '}
          <time dateTime={submission.receivedAt.toISOString()}>
            {formatDateTime(submission.receivedAt)}
          </time>
        </p>
      </McDialogHeader>

      {submission.person === null && (
        <McAlert
          variant="destructive"
          title="Not linked to a person"
          description={
            submission.unlinkedReason ??
            'This submission matched nobody in the event.'
          }
        />
      )}

      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <DetailTerm
          term="Email"
          value={submission.person?.email ?? submission.submitterEmail}
        />
        <DetailTerm
          term="Discord ID"
          value={submission.person?.discordId ?? submission.submitterDiscordId}
        />
        <DetailTerm
          term="Stage and team"
          value={stages.length > 0 ? stages.join(' · ') : null}
        />
      </dl>

      <section className="flex flex-col gap-3">
        <h3 className="header-xs text-foreground">Answers</h3>
        {submission.answers.length === 0 ? (
          <p className="paragraph-sm text-muted-foreground">
            This response holds no answer.
          </p>
        ) : (
          <dl className="flex flex-col gap-3">
            {submission.answers.map((answer) => (
              <div key={answer.id} className="flex flex-col gap-1">
                <dt className="paragraph-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  {answer.label}
                </dt>
                <dd className="paragraph-sm whitespace-pre-wrap break-words text-foreground">
                  {answerText(answer.value)}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      {submission.history.length > 1 && (
        <section className="flex flex-col gap-3">
          <h3 className="header-xs text-foreground">
            Submissions by this person
          </h3>
          <ul className="flex flex-col gap-1">
            {submission.history.map((item) => {
              const isOpen = item.id === submission.id
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(item.id)}
                    disabled={isOpen}
                    aria-current={isOpen ? 'true' : undefined}
                    className="flex min-h-11 w-full flex-wrap items-center gap-2 rounded-sm px-2 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:hover:bg-transparent"
                  >
                    <time
                      dateTime={item.receivedAt.toISOString()}
                      className="paragraph-sm text-foreground"
                    >
                      {formatDateTime(item.receivedAt)}
                    </time>
                    {item.isCurrent && <McBadge>Current</McBadge>}
                    {isOpen && (
                      <span className="paragraph-sm text-muted-foreground">
                        Open
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
          {others.length === 0 && (
            <p className="paragraph-sm text-muted-foreground">
              No other submission was found.
            </p>
          )}
        </section>
      )}
    </div>
  )
}

function DetailTerm({
  term,
  value,
}: {
  term: string
  value: string | null | undefined
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="paragraph-xs font-semibold tracking-wider text-muted-foreground uppercase">
        {term}
      </dt>
      <dd className="paragraph-sm break-words text-foreground">
        {value ?? NO_ANSWER}
      </dd>
    </div>
  )
}

function SubmissionDetailSkeleton() {
  return (
    <output
      aria-label="Loading the response"
      aria-busy="true"
      className="flex flex-col gap-3"
    >
      <McSkeleton rectangle height={24} className="w-2/3" />
      <McSkeleton rectangle height={16} className="w-1/2" />
      <McSkeleton rectangle height={80} className="w-full" />
      <McSkeleton rectangle height={80} className="w-full" />
    </output>
  )
}
