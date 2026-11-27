import { useId, useRef } from 'react'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McBadge } from '@/shared/components/ui/mc-badge'
import { McButton } from '@/shared/components/ui/mc-button'
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
import { useCan } from '@/shared/hooks/use-can'
import { toWorkflowError } from '../api/mappers'
import { useDefaultWorkflows } from '../api/queries'
import type { WorkflowPersonType } from '../types'
import { WorkflowCollection } from './WorkflowCollection'
import { WorkflowListSkeleton } from './WorkflowListSkeleton'

interface WorkflowDefaultsSettingsProps {
  /** The person types, read by the route from their own feature; undefined while loading or failed. */
  personTypes: WorkflowPersonType[] | undefined
  personTypesFailed: boolean
}

// The default workflows (S11): at most one per person type. A new event workflow can start from a copy;
// later edits here never change the copies.
export function WorkflowDefaultsSettings({
  personTypes,
  personTypesFailed,
}: WorkflowDefaultsSettingsProps) {
  const defaults = useDefaultWorkflows()
  // Cosmetic: the API refuses every change without events.create.
  const editable = useCan('events.create')
  const triggerRef = useRef<HTMLHeadingElement>(null)
  const headingId = useId()

  return (
    <section className="flex flex-col gap-3" aria-labelledby={headingId}>
      <div className="flex flex-col gap-3">
        <h2
          ref={triggerRef}
          tabIndex={-1}
          className="header-xs text-foreground"
        >
          <span className="flex min-h-11 items-center gap-2">
            <span id={headingId}>Default workflows</span>{' '}
            {defaults.data !== undefined && (
              <McBadge variant="secondary">{defaults.data.length}</McBadge>
            )}
          </span>
        </h2>

        {defaults.data === undefined &&
          (defaults.isError ? (
            <div className="flex flex-col items-start gap-3">
              <McAlert
                variant="destructive"
                title="The default workflows could not be loaded"
                description={toWorkflowError(defaults.error).message}
              />
              <McButton
                variant="secondary"
                isLoading={defaults.isFetching}
                onClick={() => void defaults.refetch()}
                className="min-h-11"
              >
                Retry
              </McButton>
            </div>
          ) : (
            <WorkflowListSkeleton label="Loading the default workflows" />
          ))}

        <div className="flex flex-col gap-3">
          <p className="paragraph-sm text-muted-foreground">
            One per person type. A new event workflow of that type can start
            from a copy of it; later edits here never change the copies.
          </p>
          {defaults.data !== undefined && (
            <WorkflowCollection
              workflows={defaults.data}
              eventId={null}
              personTypes={personTypes}
              personTypesFailed={personTypesFailed}
              editable={editable}
              headingRef={triggerRef}
            />
          )}
        </div>
      </div>
    </section>
  )
}

// For the settings route while its loader runs: the section's heading only.
export function WorkflowDefaultsSkeleton() {
  return (
    <>
      <output className="sr-only">Loading the default workflows</output>
      <McSkeleton
        rectangle
        height={44}
        className="w-full max-w-52"
        aria-hidden="true"
      />
    </>
  )
}
