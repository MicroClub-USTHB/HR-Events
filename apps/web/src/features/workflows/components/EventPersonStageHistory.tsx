import { useId } from 'react'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
import { toWorkflowError } from '../api/mappers'
import { useStageHistory, useWorkflows } from '../api/queries'

interface EventPersonStageHistoryProps {
  /** The event, whose workflows name the stages. */
  eventId: string
  eventPersonId: string
}

const dateFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
})

// Every stage move of one event person, oldest first (the history is append-only). Meant for the people drawer.
export function EventPersonStageHistory({
  eventId,
  eventPersonId,
}: EventPersonStageHistoryProps) {
  const history = useStageHistory(eventPersonId)
  const workflows = useWorkflows(eventId)
  const headingId = useId()

  // A stage deleted since keeps a readable entry.
  const stageName = (id: string) => {
    for (const workflow of workflows.data ?? []) {
      const stage = workflow.stages.find((s) => s.id === id)
      if (stage) {
        return stage.name
      }
    }
    if (workflows.data === undefined) {
      return workflows.isError ? 'An unknown stage' : '…'
    }
    return 'A deleted stage'
  }

  return (
    <section className="flex flex-col gap-2" aria-labelledby={headingId}>
      <h3 id={headingId} className="header-xs text-foreground">
        Stage history
      </h3>
      {history.data === undefined ? (
        history.isError ? (
          <div className="flex flex-col items-start gap-3">
            <McAlert
              variant="destructive"
              title="The stage history could not be loaded"
              description={toWorkflowError(history.error).message}
            />
            <McButton
              variant="secondary"
              isLoading={history.isFetching}
              onClick={() => void history.refetch()}
              className="min-h-11"
            >
              Retry
            </McButton>
          </div>
        ) : (
          <div>
            <output className="sr-only">Loading the stage history</output>
            <McSkeleton
              rectangle
              height={96}
              className="w-full"
              aria-hidden="true"
            />
          </div>
        )
      ) : history.data.length === 0 ? (
        <p className="paragraph-sm text-muted-foreground">
          No stage moves recorded yet.
        </p>
      ) : (
        <ol className="flex flex-col gap-2 border-l border-border pl-4">
          {history.data.map((move) => (
            <li key={move.id} className="flex flex-col gap-0.5">
              <span className="paragraph-sm text-foreground">
                {move.fromStageId === null
                  ? `Entered “${stageName(move.toStageId)}”`
                  : `“${stageName(move.fromStageId)}” → “${stageName(move.toStageId)}”`}
              </span>
              <span className="paragraph-xs text-muted-foreground">
                <time dateTime={move.at.toISOString()}>
                  {dateFormat.format(move.at)}
                </time>{' '}
                · by {move.actor}
              </span>
              {move.reason && (
                <span className="paragraph-xs break-words text-muted-foreground">
                  Reason: {move.reason}
                </span>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
