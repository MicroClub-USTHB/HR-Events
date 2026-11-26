import { Pencil, Trash2 } from 'lucide-react'
import { useCallback, useId, useRef, useState } from 'react'
import type { FormEvent, RefObject } from 'react'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { McBadge } from '@/shared/components/ui/mc-badge'
import { McButton } from '@/shared/components/ui/mc-button'
import { McCard } from '@/shared/components/ui/mc-card'
import { McInput } from '@/shared/components/ui/mc-input'
import { toast } from '@/shared/components/ui/mc-sonner'
import { toWorkflowError } from '../api/mappers'
import { useDeleteWorkflow, useRenameWorkflow } from '../api/mutations'
import { WORKFLOW_NAME_MAX, workflowNameSchema } from '../lib/names'
import type { Workflow, WorkflowPersonType } from '../types'
import { StageList } from './StageList'

interface WorkflowEditorProps {
  workflow: Workflow
  /** Undefined while the person types load, or when the type is unknown. */
  personType: WorkflowPersonType | undefined
  personTypeLabel: string
  editable: boolean
  /** Where focus goes once the workflow is deleted (its card is gone). */
  fallbackFocus: RefObject<HTMLElement | null>
}

// One workflow: its name, its person type and its stages, edited in place.
export function WorkflowEditor({
  workflow,
  personType,
  personTypeLabel,
  editable,
  fallbackFocus,
}: WorkflowEditorProps) {
  const headingId = useId()
  const headingRef = useRef<HTMLHeadingElement | null>(null)
  // Closing the rename form brings the heading back; focus goes to it.
  const focusHeading = useRef(false)
  const setHeading = useCallback((node: HTMLHeadingElement | null) => {
    headingRef.current = node
    if (node && focusHeading.current) {
      focusHeading.current = false
      node.focus()
    }
  }, [])
  const [isRenaming, setIsRenaming] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const deleteWorkflow = useDeleteWorkflow()
  const deleted = useRef(false)

  function remove() {
    deleteWorkflow.mutate(workflow.id, {
      onSuccess: () => {
        deleted.current = true
        setIsDeleteOpen(false)
        toast.success(`“${workflow.name}” is deleted.`)
      },
    })
  }

  return (
    <McCard>
      <section className="flex flex-col gap-4" aria-labelledby={headingId}>
        {isRenaming ? (
          <RenameForm
            workflow={workflow}
            onDone={(message) => {
              focusHeading.current = true
              setIsRenaming(false)
              if (message) {
                toast.success(message)
              }
            }}
          />
        ) : (
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex min-w-0 flex-col gap-1">
              <h3
                id={headingId}
                ref={setHeading}
                tabIndex={-1}
                className="header-xs break-words text-foreground outline-none"
              >
                {workflow.name}
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <span className="paragraph-sm text-muted-foreground">
                  For {personTypeLabel}
                </span>
                {workflow.isDefault && (
                  <McBadge variant="secondary">Default</McBadge>
                )}
              </div>
            </div>
            {editable && (
              <div className="flex shrink-0 gap-1">
                <McButton
                  variant="tertiary"
                  size="sm"
                  icon="only"
                  iconDefinition={<Pencil aria-hidden="true" />}
                  aria-label={`Rename ${workflow.name}`}
                  onClick={() => setIsRenaming(true)}
                  className="min-h-11 min-w-11"
                />
                <McButton
                  variant="tertiary"
                  size="sm"
                  icon="only"
                  iconDefinition={<Trash2 aria-hidden="true" />}
                  aria-label={`Delete ${workflow.name}`}
                  onClick={() => {
                    deleteWorkflow.reset()
                    deleted.current = false
                    setIsDeleteOpen(true)
                  }}
                  className="min-h-11 min-w-11"
                />
              </div>
            )}
          </div>
        )}
        {/* The heading stays the section's name while it is renamed. */}
        {isRenaming && (
          <span id={headingId} className="sr-only">
            {workflow.name}
          </span>
        )}

        <StageList
          workflow={workflow}
          personType={personType}
          editable={editable}
          fallbackFocus={headingRef}
        />
      </section>

      <ConfirmDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        title={`Delete “${workflow.name}”?`}
        description="The workflow and its stages are deleted. A workflow that people already follow cannot be deleted. This cannot be undone."
        confirmLabel="Delete"
        onConfirm={remove}
        finalFocus={() => (deleted.current ? fallbackFocus.current : true)}
        isPending={deleteWorkflow.isPending}
        error={
          deleteWorkflow.isError
            ? toWorkflowError(deleteWorkflow.error).message
            : undefined
        }
      />
    </McCard>
  )
}

function RenameForm({
  workflow,
  onDone,
}: {
  workflow: Workflow
  onDone: (message?: string) => void
}) {
  const renameWorkflow = useRenameWorkflow()
  const [name, setName] = useState(workflow.name)
  const [error, setError] = useState<string>()
  const inputRef = useRef<HTMLInputElement | null>(null)
  const focusOnMount = useCallback((node: HTMLInputElement | null) => {
    inputRef.current = node
    node?.focus()
  }, [])

  function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    const parsed = workflowNameSchema.safeParse(name)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message)
      return
    }
    if (parsed.data === workflow.name) {
      onDone()
      return
    }
    renameWorkflow.mutate(
      { id: workflow.id, name: parsed.data },
      {
        onSuccess: (saved) => onDone(`Renamed to “${saved.name}”.`),
        onError: (failure) => {
          const { message, fields } = toWorkflowError(failure)
          setError(fields.name ?? message)
          inputRef.current?.focus()
        },
      },
    )
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex flex-col gap-2 sm:flex-row sm:items-start"
    >
      <McInput
        ref={focusOnMount}
        aria-label={`New name for ${workflow.name}`}
        required
        autoComplete="off"
        maxLength={WORKFLOW_NAME_MAX}
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            onDone()
          }
        }}
        error={error}
        className="min-w-0 flex-1"
      />
      <div className="flex gap-2">
        <McButton
          type="submit"
          disabled={renameWorkflow.isPending}
          className="min-h-11"
        >
          {renameWorkflow.isPending ? 'Saving…' : 'Save'}
        </McButton>
        <McButton
          type="button"
          variant="secondary"
          onClick={() => onDone()}
          className="min-h-11"
        >
          Cancel
        </McButton>
      </div>
    </form>
  )
}
