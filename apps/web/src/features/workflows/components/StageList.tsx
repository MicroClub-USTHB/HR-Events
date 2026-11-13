import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import type { DragEndEvent } from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { Plus } from 'lucide-react'
import { useCallback, useId, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { toast } from '@/shared/components/ui/mc-sonner'
import { sortableAnnouncements } from '@/shared/lib/sortable-announcements'
import { toWorkflowError } from '../api/mappers'
import { useDeleteStage, useReorderStages } from '../api/mutations'
import { reorderStageIds } from '../lib/stage-rules'
import type { Workflow, WorkflowPersonType, WorkflowStage } from '../types'
import { AddStageForm } from './AddStageForm'
import { StageRow } from './StageRow'

interface StageListProps {
  workflow: Workflow
  personType: WorkflowPersonType | undefined
  editable: boolean
  /** Where focus goes after a stage is deleted (its row and buttons are gone). */
  fallbackFocus: RefObject<HTMLElement | null>
}

// The stages of one workflow, in order. Each change is saved at once; a refusal shows above the list.
export function StageList({
  workflow,
  personType,
  editable,
  fallbackFocus,
}: StageListProps) {
  const reorderStages = useReorderStages()
  const deleteStage = useDeleteStage()
  const [error, setError] = useState<string>()
  // The order shown while a drop is being saved, so the stage stays where it was dropped; the saved
  // list (or, after a refusal, the old one) replaces it.
  const [pendingOrder, setPendingOrder] = useState<string[]>()
  const instructionsId = useId()
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )
  const stages = pendingOrder
    ? pendingOrder.flatMap((id) => {
        const stage = workflow.stages.find((s) => s.id === id)
        return stage ? [stage] : []
      })
    : workflow.stages
  const [isAdding, setIsAdding] = useState(false)
  // Kept after the dialog starts closing, so its title still names the stage during the exit animation.
  const [deleting, setDeleting] = useState<WorkflowStage>()
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const deleted = useRef(false)
  // Closing the add form brings the Add stage button back; focus returns to it.
  const focusAdd = useRef(false)
  const addButtonRef = useCallback((node: HTMLButtonElement | null) => {
    if (node && focusAdd.current) {
      focusAdd.current = false
      node.focus()
    }
  }, [])

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over) {
      return
    }
    const stageIds = reorderStageIds(
      workflow.stages,
      String(active.id),
      String(over.id),
    )
    const stage = workflow.stages.find((s) => s.id === active.id)
    if (!stageIds || !stage) {
      return
    }
    setError(undefined)
    setPendingOrder(stageIds)
    reorderStages.mutate(
      { workflowId: workflow.id, stageIds },
      {
        onSuccess: () => toast.success(`“${stage.name}” moved.`),
        onError: (failure) => setError(toWorkflowError(failure).message),
        onSettled: () => setPendingOrder(undefined),
      },
    )
  }

  function remove(stage: WorkflowStage) {
    deleteStage.mutate(stage.id, {
      onSuccess: () => {
        deleted.current = true
        setIsDeleteOpen(false)
        toast.success(`“${stage.name}” is deleted.`)
      },
    })
  }

  return (
    <div className="flex flex-col gap-3">
      {error && (
        <McAlert
          variant="destructive"
          title="The change was not saved"
          description={error}
        />
      )}
      {editable && (
        <p id={instructionsId} className="paragraph-xs text-muted-foreground">
          Drag a handle to reorder, or focus it and press Space, the arrow keys,
          then Space again.
        </p>
      )}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={onDragEnd}
        accessibility={{
          announcements: sortableAnnouncements(
            stages.map((stage) => stage.id),
            (id) =>
              stages.find((stage) => stage.id === id)?.name ?? 'The stage',
          ),
        }}
      >
        <SortableContext
          items={stages.map((stage) => stage.id)}
          strategy={verticalListSortingStrategy}
        >
          <ol
            className="flex flex-col gap-2"
            aria-label={`Stages of ${workflow.name}`}
          >
            {stages.map((stage, index) => (
              <StageRow
                key={stage.id}
                stage={stage}
                position={index + 1}
                workflow={workflow}
                personType={personType}
                editable={editable}
                isBusy={reorderStages.isPending}
                instructionsId={instructionsId}
                onDelete={() => {
                  deleteStage.reset()
                  deleted.current = false
                  setDeleting(stage)
                  setIsDeleteOpen(true)
                }}
                onSaved={(message) => {
                  setError(undefined)
                  toast.success(message)
                }}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>

      {editable &&
        (isAdding ? (
          <AddStageForm
            workflow={workflow}
            onDone={(message) => {
              focusAdd.current = true
              setIsAdding(false)
              if (message) {
                setError(undefined)
                toast.success(message)
              }
            }}
          />
        ) : (
          <McButton
            ref={addButtonRef}
            variant="secondary"
            size="sm"
            icon="leading"
            iconDefinition={<Plus aria-hidden="true" />}
            onClick={() => setIsAdding(true)}
            className="min-h-11 self-start"
          >
            Add stage
          </McButton>
        ))}

      <ConfirmDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        title={`Delete “${deleting?.name ?? ''}”?`}
        description="The stage leaves this workflow. Forms and filters that point at it lose it. This cannot be undone."
        confirmLabel="Delete"
        onConfirm={() => {
          if (deleting) {
            remove(deleting)
          }
        }}
        finalFocus={() => (deleted.current ? fallbackFocus.current : true)}
        isPending={deleteStage.isPending}
        error={
          deleteStage.isError
            ? toWorkflowError(deleteStage.error).message
            : undefined
        }
      />
    </div>
  )
}
