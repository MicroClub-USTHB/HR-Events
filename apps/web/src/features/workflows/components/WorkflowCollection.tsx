import {
  ChevronsDownUp,
  ChevronsUpDown,
  Plus,
  Workflow as WorkflowIcon,
} from 'lucide-react'
import { useRef, useState } from 'react'
import type { RefObject } from 'react'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { toast } from '@/shared/components/ui/mc-sonner'
import type { Workflow, WorkflowPersonType } from '../types'
import { WorkflowEditor } from './WorkflowEditor'
import { WorkflowFormDialog } from './WorkflowFormDialog'

interface WorkflowCollectionProps {
  workflows: Workflow[]
  /** The event of the list; null for the default workflows. */
  eventId: string | null
  /** Undefined while the list loads or when it failed. */
  personTypes: WorkflowPersonType[] | undefined
  personTypesFailed: boolean
  editable: boolean
  /** The section heading: focus goes there when a deleted workflow's card is gone. */
  headingRef: RefObject<HTMLElement | null>
}

// The workflows of one place (an event, or the defaults), then the person types that have none yet.
// A type without a workflow is not an error: intake simply cannot admit anyone of that type yet.
export function WorkflowCollection({
  workflows,
  eventId,
  personTypes,
  personTypesFailed,
  editable,
  headingRef,
}: WorkflowCollectionProps) {
  const [creatingFor, setCreatingFor] = useState<string>()
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const created = useRef(false)
  // The folded workflows (open is the default, so a new workflow shows its stages).
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(
    () => new Set(),
  )
  const allCollapsed =
    workflows.length > 0 && workflows.every((w) => collapsed.has(w.id))

  function setWorkflowOpen(id: string, open: boolean) {
    setCollapsed((current) => {
      const next = new Set(current)
      if (open) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const typeLabel = (id: string) => {
    const type = personTypes?.find((t) => t.id === id)
    if (type) {
      return type.name
    }
    return personTypes === undefined && !personTypesFailed
      ? 'a person type (loading…)'
      : 'an unknown person type'
  }
  const activeTypes = personTypes?.filter((type) => !type.archived) ?? []
  // Several event workflows may share a type; the defaults allow one per type.
  const withoutWorkflow = activeTypes.filter(
    (type) => !workflows.some((workflow) => workflow.personTypeId === type.id),
  )
  const creatableTypes = eventId === null ? withoutWorkflow : activeTypes

  function startCreate(personTypeId?: string) {
    created.current = false
    setCreatingFor(personTypeId)
    setIsCreateOpen(true)
  }

  return (
    <div className="flex flex-col gap-4">
      {personTypesFailed && (
        <McAlert
          variant="default"
          title="The person types could not be loaded"
          description="The workflows are shown without their type names."
        />
      )}

      {((editable && creatableTypes.length > 0) || workflows.length > 1) && (
        <div className="flex flex-wrap items-center gap-2">
          {editable && creatableTypes.length > 0 && (
            <McButton
              icon="leading"
              iconDefinition={<Plus aria-hidden="true" />}
              onClick={() => startCreate()}
              className="min-h-11"
            >
              {eventId === null ? 'New default workflow' : 'New workflow'}
            </McButton>
          )}
          {workflows.length > 1 && (
            <McButton
              variant="tertiary"
              size="sm"
              icon="leading"
              iconDefinition={
                allCollapsed ? (
                  <ChevronsUpDown aria-hidden="true" />
                ) : (
                  <ChevronsDownUp aria-hidden="true" />
                )
              }
              onClick={() =>
                setCollapsed(
                  allCollapsed
                    ? new Set()
                    : new Set(workflows.map((w) => w.id)),
                )
              }
              className="ms-auto min-h-11"
            >
              {allCollapsed ? 'Expand all' : 'Collapse all'}
            </McButton>
          )}
        </div>
      )}

      {workflows.length === 0 && (
        <EmptyState
          icon={<WorkflowIcon />}
          title={
            eventId === null ? 'No default workflows yet' : 'No workflows yet'
          }
          description={
            eventId === null
              ? 'A default gives each new event workflow of its type a ready set of stages.'
              : 'Each person type of the event follows its own workflow. Until one exists, nobody of that type can be admitted.'
          }
        />
      )}

      {workflows.map((workflow) => (
        <WorkflowEditor
          key={workflow.id}
          workflow={workflow}
          personType={personTypes?.find((t) => t.id === workflow.personTypeId)}
          personTypeLabel={typeLabel(workflow.personTypeId)}
          editable={editable}
          fallbackFocus={headingRef}
          open={!collapsed.has(workflow.id)}
          onOpenChange={(open) => setWorkflowOpen(workflow.id, open)}
        />
      ))}

      {withoutWorkflow.length > 0 && workflows.length > 0 && (
        <ul
          className="flex flex-col gap-2"
          aria-label="Person types without a workflow"
        >
          {withoutWorkflow.map((type) => (
            <li
              key={type.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-border px-3 py-1"
            >
              <span className="paragraph-sm text-muted-foreground">
                <span className="font-semibold text-foreground">
                  {type.name}
                </span>
                :{' '}
                {eventId === null
                  ? 'No default workflow for this type yet'
                  : 'No workflow for this type yet'}
              </span>
              {editable && (
                <McButton
                  variant="secondary"
                  size="sm"
                  onClick={() => startCreate(type.id)}
                  className="min-h-11"
                >
                  Create for {type.name}
                </McButton>
              )}
            </li>
          ))}
        </ul>
      )}

      <WorkflowFormDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        eventId={eventId}
        personTypes={creatableTypes}
        initialPersonTypeId={creatingFor}
        onSaved={(workflow) => {
          created.current = true
          toast.success(`“${workflow.name}” is created.`)
        }}
        // The button that opened it may be gone (its type now has a workflow): focus goes to the heading.
        finalFocus={() => (created.current ? headingRef.current : true)}
      />
    </div>
  )
}
