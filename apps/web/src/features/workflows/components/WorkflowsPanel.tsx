import { useId, useRef } from 'react'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { useCan } from '@/shared/hooks/use-can'
import { toWorkflowError } from '../api/mappers'
import { useWorkflows } from '../api/queries'
import type { WorkflowPersonType } from '../types'
import { WorkflowCollection } from './WorkflowCollection'
import { WorkflowListSkeleton } from './WorkflowListSkeleton'

interface WorkflowsPanelProps {
  eventId: string
  /** The workflows of an archived event stay readable, but the API refuses every change (51002). */
  eventArchived: boolean
  /** The person types, read by the route from their own feature; undefined while loading or failed. */
  personTypes: WorkflowPersonType[] | undefined
  personTypesFailed: boolean
}

// The Workflows tab of an event (scope S11): one workflow per person type it involves, each with its stages.
export function WorkflowsPanel({
  eventId,
  eventArchived,
  personTypes,
  personTypesFailed,
}: WorkflowsPanelProps) {
  const workflows = useWorkflows(eventId)
  // Cosmetic: the API refuses every change without events.create.
  const canWrite = useCan('events.create')
  const editable = canWrite && !eventArchived
  const headingId = useId()
  const headingRef = useRef<HTMLHeadingElement>(null)

  return (
    <section className="flex flex-col gap-4" aria-labelledby={headingId}>
      <div className="flex flex-col gap-1">
        <h2
          id={headingId}
          ref={headingRef}
          tabIndex={-1}
          className="header-xs text-foreground outline-none"
        >
          Workflows
        </h2>
        <p className="paragraph-sm text-muted-foreground">
          The stages each type of person goes through in this event.
          {!canWrite &&
            ' You can read them; only members who manage events can change them.'}
        </p>
      </div>

      {workflows.data === undefined ? (
        workflows.isError ? (
          <div className="flex flex-col items-start gap-3">
            <McAlert
              variant="destructive"
              title="The workflows could not be loaded"
              description={toWorkflowError(workflows.error).message}
            />
            <McButton
              variant="secondary"
              isLoading={workflows.isFetching}
              onClick={() => void workflows.refetch()}
              className="min-h-11"
            >
              Retry
            </McButton>
          </div>
        ) : (
          <WorkflowListSkeleton label="Loading the workflows" />
        )
      ) : (
        <WorkflowCollection
          workflows={workflows.data}
          eventId={eventId}
          personTypes={personTypes}
          personTypesFailed={personTypesFailed}
          editable={editable}
          headingRef={headingRef}
        />
      )}
    </section>
  )
}
