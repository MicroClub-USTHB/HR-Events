import { ArrowDown, ArrowUp, Pencil, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { McBadge } from '@/shared/components/ui/mc-badge'
import { McButton } from '@/shared/components/ui/mc-button'
import { useStageOccupancy } from '../api/queries'
import { STAGE_KIND_TEXT } from '../lib/stage-kinds'
import { deleteBlockReason } from '../lib/stage-rules'
import type { Workflow, WorkflowPersonType, WorkflowStage } from '../types'
import { StageEditForm } from './StageEditForm'

/** Asks a row to take focus on one of its move buttons after it moved; a new object for each request. */
export interface MoveFocusRequest {
  stageId: string
  step: -1 | 1
}

interface StageRowProps {
  stage: WorkflowStage
  workflow: Workflow
  personType: WorkflowPersonType | undefined
  /** Shows the write controls (events.create, event not archived). */
  editable: boolean
  /** Another change of this workflow runs: the move buttons wait. */
  isBusy: boolean
  onMove: (step: -1 | 1) => void
  onDelete: () => void
  onSaved: (message: string) => void
  focusRequest: MoveFocusRequest | undefined
}

// One stage: its place, name and kind. Editors move it, edit it in place, or delete it when nothing forbids it.
export function StageRow({
  stage,
  workflow,
  personType,
  editable,
  isBusy,
  onMove,
  onDelete,
  onSaved,
  focusRequest,
}: StageRowProps) {
  const [isEditing, setIsEditing] = useState(false)
  const reasonId = useId()
  const upRef = useRef<HTMLButtonElement>(null)
  const downRef = useRef<HTMLButtonElement>(null)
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
  const index = workflow.stages.findIndex((s) => s.id === stage.id)
  const isFirst = index === 0
  const isLast = index === workflow.stages.length - 1

  // Moving a row can move its DOM node, which drops focus: the moved row's button takes it back.
  useEffect(() => {
    if (focusRequest?.stageId === stage.id) {
      ;(focusRequest.step === -1 ? upRef : downRef).current?.focus()
    }
  }, [focusRequest, stage.id])

  if (isEditing) {
    return (
      <li className="rounded-lg border border-border bg-card p-3">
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
    <li className="flex flex-col gap-2 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-start">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span
          className="paragraph-sm flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary font-semibold text-secondary-foreground"
          aria-hidden="true"
        >
          {index + 1}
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
            ref={upRef}
            variant="tertiary"
            size="sm"
            icon="only"
            iconDefinition={<ArrowUp aria-hidden="true" />}
            aria-label={`Move ${stage.name} up`}
            // Focusable at the edge too, so focus is never dropped after a move.
            focusableWhenDisabled
            disabled={isFirst || isBusy}
            onClick={() => onMove(-1)}
            className="min-h-11 min-w-11"
          />
          <McButton
            ref={downRef}
            variant="tertiary"
            size="sm"
            icon="only"
            iconDefinition={<ArrowDown aria-hidden="true" />}
            aria-label={`Move ${stage.name} down`}
            focusableWhenDisabled
            disabled={isLast || isBusy}
            onClick={() => onMove(1)}
            className="min-h-11 min-w-11"
          />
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
