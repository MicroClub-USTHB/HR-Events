import { Plus } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { toast } from '@/shared/components/ui/mc-sonner'
import { toWorkflowError } from '../api/mappers'
import { useDeleteStage, useReorderStages } from '../api/mutations'
import { moveStage } from '../lib/stage-rules'
import type { Workflow, WorkflowPersonType, WorkflowStage } from '../types'
import { AddStageForm } from './AddStageForm'
import { StageRow } from './StageRow'
import type { MoveFocusRequest } from './StageRow'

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
  const [focusRequest, setFocusRequest] = useState<MoveFocusRequest>()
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

  function move(stage: WorkflowStage, step: -1 | 1) {
    const stageIds = moveStage(workflow.stages, stage.id, step)
    if (!stageIds) {
      return
    }
    setError(undefined)
    reorderStages.mutate(
      { workflowId: workflow.id, stageIds },
      {
        onSuccess: () => {
          setFocusRequest({ stageId: stage.id, step })
          toast.success(`“${stage.name}” moved ${step === -1 ? 'up' : 'down'}.`)
        },
        onError: (failure) => setError(toWorkflowError(failure).message),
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
      <ol
        className="flex flex-col gap-2"
        aria-label={`Stages of ${workflow.name}`}
      >
        {workflow.stages.map((stage) => (
          <StageRow
            key={stage.id}
            stage={stage}
            workflow={workflow}
            personType={personType}
            editable={editable}
            isBusy={reorderStages.isPending}
            onMove={(step) => move(stage, step)}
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
            focusRequest={
              focusRequest?.stageId === stage.id ? focusRequest : undefined
            }
          />
        ))}
      </ol>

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
