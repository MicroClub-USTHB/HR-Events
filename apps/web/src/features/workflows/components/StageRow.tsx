import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Pencil, Trash2 } from 'lucide-react'
import { useCallback, useId, useRef, useState } from 'react'
import { McBadge } from '@/shared/components/ui/mc-badge'
import { McButton } from '@/shared/components/ui/mc-button'
import { cn } from '@/shared/lib/utils'
import { useStageOccupancy } from '../api/queries'
import { STAGE_KIND_TEXT } from '../lib/stage-kinds'
import { deleteBlockReason } from '../lib/stage-rules'
import type { Workflow, WorkflowPersonType, WorkflowStage } from '../types'
import { StageEditForm } from './StageEditForm'

interface StageRowProps {
  stage: WorkflowStage
  /** Its place in the list as shown (1-based). */
  position: number
  workflow: Workflow
  personType: WorkflowPersonType | undefined
  /** Shows the write controls (events.create, event not archived). */
  editable: boolean
  /** A new order of this workflow is being saved: dragging waits. */
  isBusy: boolean
  /** The id of the text that explains how to drag with the keyboard. */
  instructionsId: string
  onDelete: () => void
  onSaved: (message: string) => void
}

// One stage: its place, name and kind. Editors drag it by its handle, edit it in place, or delete it when nothing forbids it.
export function StageRow({
  stage,
  position,
  workflow,
  personType,
  editable,
  isBusy,
  instructionsId,
  onDelete,
  onSaved,
}: StageRowProps) {
  const [isEditing, setIsEditing] = useState(false)
  const reasonId = useId()
  // Closing the edit form brings the Edit button back; focus returns to it.
  const focusEdit = useRef(false)
  const editRef = useCallback((node: HTMLButtonElement | null) => {
    if (node && focusEdit.current) {
      focusEdit.current = false
      node.focus()
    }
  }, [])
  const occupancy = useStageOccupancy(
    workflow.eventId,
    stage.id,
    editable && !isEditing,
  )
  const blockReason = deleteBlockReason(
    stage,
    workflow,
    personType,
    occupancy.data,
  )
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: stage.id, disabled: !editable || isEditing || isBusy })
  const sortableStyle = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  if (isEditing) {
    return (
      <li
        ref={setNodeRef}
        style={sortableStyle}
        className="rounded-lg border border-border bg-card p-3"
      >
        <StageEditForm
          stage={stage}
          workflow={workflow}
          personType={personType}
          onDone={(message) => {
            focusEdit.current = true
            setIsEditing(false)
            if (message) {
              onSaved(message)
            }
          }}
        />
      </li>
    )
  }

  return (
    <li
      ref={setNodeRef}
      style={sortableStyle}
      className={cn(
        'flex flex-col gap-2 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-start',
        isDragging && 'relative z-10 shadow-md',
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        {editable && (
          <button
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            aria-label={`Move ${stage.name}`}
            aria-describedby={instructionsId}
            className="-my-1.5 -ml-1.5 flex min-h-11 min-w-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <GripVertical aria-hidden="true" className="size-4" />
          </button>
        )}
        <span
          className="paragraph-sm flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary font-semibold text-secondary-foreground"
          aria-hidden="true"
        >
          {position}
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="paragraph-md font-semibold break-words text-foreground">
              {stage.name}
            </span>
            <McBadge variant="secondary">
              {STAGE_KIND_TEXT[stage.kind].label}
            </McBadge>
          </div>
          <p className="paragraph-xs text-muted-foreground">
            {STAGE_KIND_TEXT[stage.kind].description}
          </p>
          {editable && blockReason && (
            <p id={reasonId} className="paragraph-xs text-muted-foreground">
              Cannot be deleted: {blockReason}
            </p>
          )}
        </div>
      </div>
      {editable && (
        <div className="flex shrink-0 flex-wrap gap-1 self-end sm:self-start">
          <McButton
            ref={editRef}
            variant="tertiary"
            size="sm"
            icon="only"
            iconDefinition={<Pencil aria-hidden="true" />}
            aria-label={`Edit ${stage.name}`}
            onClick={() => setIsEditing(true)}
            className="min-h-11 min-w-11"
          />
          <McButton
            variant="tertiary"
            size="sm"
            icon="only"
            iconDefinition={<Trash2 aria-hidden="true" />}
            aria-label={`Delete ${stage.name}`}
            // Disabled but reachable, so the reason is read with it.
            focusableWhenDisabled
            // Also while the people in it are counted, so a full stage is never offered for deletion.
            disabled={blockReason !== undefined || occupancy.isLoading}
            aria-describedby={blockReason ? reasonId : undefined}
            onClick={onDelete}
            className="min-h-11 min-w-11"
          />
        </div>
      )}
    </li>
  )
}
