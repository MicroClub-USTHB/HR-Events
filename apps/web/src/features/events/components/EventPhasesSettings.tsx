import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  ListOrdered,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { DragEvent, FormEvent, RefObject } from 'react'
import { z } from 'zod'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { McInput } from '@/shared/components/ui/mc-input'
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
import { toast } from '@/shared/components/ui/mc-sonner'
import { useCan } from '@/shared/hooks/use-can'
import { cn } from '@/shared/lib/utils'
import { toEventError } from '../api/mappers'
import {
  useCreatePhase,
  useDeletePhase,
  useRenamePhase,
  useReorderPhases,
} from '../api/mutations'
import { usePhases } from '../api/queries'
import type { EventPhase } from '../types'

// Same limits as the API (apps/api event.phase.constant.ts).
const NAME_MAX = 120
const LIST_MAX = 100

const phaseNameSchema = z
  .string()
  .trim()
  .min(1, 'Enter a name.')
  .max(NAME_MAX, `Keep the name under ${NAME_MAX} characters.`)

type MoveButton = 'up' | 'down'

/** After a move, the button that keeps keyboard focus on the moved row. */
interface FocusRequest {
  id: string
  index: number
  button: MoveButton
}

/** Every id in its new order, with `id` moved to `index`. */
function moveId(phases: EventPhase[], id: string, index: number): string[] {
  const ids = phases.map((phase) => phase.id)
  const from = ids.indexOf(id)
  ids.splice(from, 1)
  ids.splice(index, 0, id)
  return ids
}

// The club-wide phase list (S3). Order is changed by dragging a row, or with the
// Move up / Move down buttons, which are the keyboard and screen-reader way.
export function EventPhasesSettings() {
  const phases = usePhases()
  // Cosmetic: the API refuses every change without events.create.
  const editable = useCan('events.create')

  return (
    <section className="flex flex-col gap-4" aria-labelledby="event-phases">
      <div className="flex flex-col gap-1">
        <h2 id="event-phases" className="header-xs text-foreground">
          Event phases
        </h2>
        <p className="paragraph-sm text-muted-foreground">
          The list every event takes its current phase from, in order.
        </p>
      </div>

      {phases.data === undefined ? (
        phases.isError ? (
          <div className="flex flex-col items-start gap-3">
            <McAlert
              variant="destructive"
              title="The phases could not be loaded"
              description={toEventError(phases.error).message}
            />
            <McButton
              variant="secondary"
              onClick={() => void phases.refetch()}
              className="min-h-11"
            >
              Retry
            </McButton>
          </div>
        ) : (
          <PhaseListSkeleton />
        )
      ) : editable ? (
        <PhaseEditor phases={phases.data} />
      ) : (
        <PhaseList phases={phases.data} />
      )}
    </section>
  )
}

function PhaseListSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      <output className="sr-only">Loading the phases</output>
      {Array.from({ length: 4 }, (_, row) => (
        <McSkeleton
          key={row}
          rectangle
          height={44}
          className="w-full"
          aria-hidden="true"
        />
      ))}
    </div>
  )
}

// For the settings route while its loader runs: the section heading, then the rows.
export function EventPhasesSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <McSkeleton
        rectangle
        height={24}
        className="w-full max-w-40"
        aria-hidden="true"
      />
      <PhaseListSkeleton />
    </div>
  )
}

// Read-only, for members without events.create.
function PhaseList({ phases }: { phases: EventPhase[] }) {
  if (phases.length === 0) {
    return (
      <EmptyState
        icon={<ListOrdered />}
        title="No phases yet"
        description="A member who can create events adds them here."
      />
    )
  }
  return (
    <ol className="flex flex-col gap-2">
      {phases.map((phase, index) => (
        <li
          key={phase.id}
          className="flex min-h-11 items-center gap-2 rounded-lg border border-border bg-card px-3"
        >
          {/* The list already gives the position to screen readers. */}
          <span
            aria-hidden="true"
            className="paragraph-sm w-6 shrink-0 text-muted-foreground"
          >
            {index + 1}.
          </span>
          <span className="paragraph-md min-w-0 break-words text-foreground">
            {phase.name}
          </span>
        </li>
      ))}
    </ol>
  )
}

function PhaseEditor({ phases }: { phases: EventPhase[] }) {
  const reorder = useReorderPhases()
  const deletePhase = useDeletePhase()
  const [toDelete, setToDelete] = useState<EventPhase>()
  const [draggedId, setDraggedId] = useState<string>()
  const [dropIndex, setDropIndex] = useState<number>()
  const [reorderError, setReorderError] = useState<string>()
  const [focusRequest, setFocusRequest] = useState<FocusRequest>()
  // A deleted row takes the Delete button that opened the dialog with it: focus goes to the New phase field.
  const addInputRef = useRef<HTMLInputElement>(null)
  const deleted = useRef(false)

  /** `button` is the Move button used, if any: focus then stays on that row. */
  function moveTo(phase: EventPhase, index: number, button?: MoveButton) {
    const current = phases.findIndex(({ id }) => id === phase.id)
    if (index < 0 || index >= phases.length || index === current) {
      return
    }
    setReorderError(undefined)
    if (button) {
      // At either end the pressed button turns disabled, so the other one takes focus.
      const edge =
        (button === 'up' && index === 0) ||
        (button === 'down' && index === phases.length - 1)
      setFocusRequest({
        id: phase.id,
        index,
        button: edge ? (button === 'up' ? 'down' : 'up') : button,
      })
    }
    // Announced once the API has kept the order, never next to "The order was not saved".
    reorder.mutate(moveId(phases, phase.id, index), {
      onSuccess: () =>
        toast.success(
          `“${phase.name}” moved to position ${index + 1} of ${phases.length}.`,
        ),
      onError: (error) => {
        setFocusRequest(undefined)
        setReorderError(toEventError(error).message)
      },
    })
  }

  function endDrag() {
    setDraggedId(undefined)
    setDropIndex(undefined)
  }

  function dropOn(event: DragEvent, index: number) {
    event.preventDefault()
    const dragged = phases.find(({ id }) => id === draggedId)
    if (dragged) {
      moveTo(dragged, index)
    }
    endDrag()
  }

  function confirmDelete() {
    if (!toDelete) {
      return
    }
    deletePhase.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success(`“${toDelete.name}” deleted.`)
        deleted.current = true
        setToDelete(undefined)
      },
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <AddPhaseForm
        isFull={phases.length >= LIST_MAX}
        inputRef={addInputRef}
        onAdded={(name) => toast.success(`“${name}” added.`)}
      />

      {reorderError && (
        <McAlert
          variant="destructive"
          title="The order was not saved"
          description={reorderError}
        />
      )}

      {phases.length === 0 ? (
        <EmptyState
          icon={<ListOrdered />}
          title="No phases yet"
          description="Add the first one above; events can then be put in it."
        />
      ) : (
        <ol className="flex flex-col gap-2">
          {phases.map((phase, index) => (
            <PhaseRow
              key={phase.id}
              phase={phase}
              index={index}
              count={phases.length}
              isDragged={phase.id === draggedId}
              isDropTarget={draggedId !== undefined && dropIndex === index}
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = 'move'
                event.dataTransfer.setData('text/plain', phase.id)
                setDraggedId(phase.id)
              }}
              onDragOver={(event) => {
                if (draggedId) {
                  // Allowing the drop: without this the browser refuses it.
                  event.preventDefault()
                  setDropIndex(index)
                }
              }}
              onDrop={(event) => dropOn(event, index)}
              onDragEnd={endDrag}
              onMove={(to, button) => moveTo(phase, to, button)}
              onRenamed={(name) => toast.success(`Renamed to “${name}”.`)}
              focusButton={
                focusRequest?.id === phase.id && focusRequest.index === index
                  ? focusRequest.button
                  : undefined
              }
              onFocused={() => setFocusRequest(undefined)}
              onDelete={() => {
                deletePhase.reset()
                deleted.current = false
                setToDelete(phase)
              }}
            />
          ))}
        </ol>
      )}

      <ConfirmDialog
        open={toDelete !== undefined}
        onOpenChange={(open) => {
          if (!open) {
            setToDelete(undefined)
          }
        }}
        title={`Delete “${toDelete?.name ?? ''}”?`}
        description="It leaves the phase list for good. A phase still used by an event cannot be deleted."
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        finalFocus={() => (deleted.current ? addInputRef.current : true)}
        isPending={deletePhase.isPending}
        error={
          deletePhase.isError
            ? toEventError(deletePhase.error).message
            : undefined
        }
      />
    </div>
  )
}

function AddPhaseForm({
  isFull,
  inputRef,
  onAdded,
}: {
  isFull: boolean
  inputRef: RefObject<HTMLInputElement | null>
  onAdded: (name: string) => void
}) {
  const createPhase = useCreatePhase()
  const [name, setName] = useState('')
  const [error, setError] = useState<string>()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = phaseNameSchema.safeParse(name)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message)
      return
    }
    setError(undefined)
    createPhase.mutate(parsed.data, {
      onSuccess: (phase) => {
        setName('')
        onAdded(phase.name)
      },
      onError: (failure) => setError(toEventError(failure).message),
    })
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex flex-col gap-2 sm:flex-row sm:items-start"
    >
      <McInput
        ref={inputRef}
        name="phaseName"
        label="New phase"
        placeholder="Sponsors"
        maxLength={NAME_MAX}
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={error}
        description={
          isFull ? `The list is full (${LIST_MAX} phases at most).` : undefined
        }
        disabled={isFull}
        className="flex-1"
      />
      <McButton
        type="submit"
        icon="leading"
        iconDefinition={<Plus aria-hidden="true" />}
        disabled={isFull || createPhase.isPending}
        // Lines the button up with the field, below its label.
        className="min-h-11 sm:mt-6.5"
      >
        {createPhase.isPending ? 'Adding…' : 'Add'}
      </McButton>
    </form>
  )
}

interface PhaseRowProps {
  phase: EventPhase
  index: number
  count: number
  isDragged: boolean
  isDropTarget: boolean
  onDragStart: (event: DragEvent) => void
  onDragOver: (event: DragEvent) => void
  onDrop: (event: DragEvent) => void
  onDragEnd: () => void
  onMove: (index: number, button: MoveButton) => void
  onRenamed: (name: string) => void
  onDelete: () => void
  /** Set once the row has moved after a Move button: that button takes focus. */
  focusButton: MoveButton | undefined
  onFocused: () => void
}

function PhaseRow({
  phase,
  index,
  count,
  isDragged,
  isDropTarget,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onMove,
  onRenamed,
  onDelete,
  focusButton,
  onFocused,
}: PhaseRowProps) {
  const renamePhase = useRenamePhase()
  const [isRenaming, setIsRenaming] = useState(false)
  const [draft, setDraft] = useState(phase.name)
  const [error, setError] = useState<string>()
  const upRef = useRef<HTMLButtonElement>(null)
  const downRef = useRef<HTMLButtonElement>(null)
  // Closing the rename form brings the Rename button back; focus returns to it.
  const focusRenameButton = useRef(false)

  // Runs once the row sits at its new place: moving a focused element drops its focus.
  useEffect(() => {
    if (focusButton) {
      ;(focusButton === 'up' ? upRef : downRef).current?.focus()
      onFocused()
    }
  }, [focusButton, onFocused])

  // Called once per mount, unlike an inline callback which re-runs on every render.
  const focusOnMount = useCallback((node: HTMLElement | null) => {
    node?.focus()
  }, [])
  const renameButtonRef = useCallback((node: HTMLButtonElement | null) => {
    if (node && focusRenameButton.current) {
      focusRenameButton.current = false
      node.focus()
    }
  }, [])

  function closeRename() {
    focusRenameButton.current = true
    setIsRenaming(false)
  }

  function startRename() {
    setDraft(phase.name)
    setError(undefined)
    setIsRenaming(true)
  }

  function submitRename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = phaseNameSchema.safeParse(draft)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message)
      return
    }
    if (parsed.data === phase.name) {
      closeRename()
      return
    }
    renamePhase.mutate(
      { id: phase.id, name: parsed.data },
      {
        onSuccess: (renamed) => {
          closeRename()
          onRenamed(renamed.name)
        },
        onError: (failure) => setError(toEventError(failure).message),
      },
    )
  }

  return (
    <li>
      {/* Dragging is the mouse way to reorder; Move up / Move down below are the keyboard way. */}
      <div
        // A row being renamed is not draggable, so its text can be selected.
        draggable={!isRenaming}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDrop={onDrop}
        onDragEnd={onDragEnd}
        className={cn(
          'flex flex-col gap-2 rounded-lg border border-border bg-card p-2 sm:flex-row sm:items-center',
          !isRenaming && 'cursor-grab',
          isDragged && 'opacity-50',
          isDropTarget && 'ring-2 ring-ring',
        )}
      >
        <div className="flex flex-1 items-center gap-2">
          <GripVertical
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          {/* The list already gives the position to screen readers. */}
          <span
            aria-hidden="true"
            className="paragraph-sm w-6 shrink-0 text-muted-foreground"
          >
            {index + 1}.
          </span>
          {isRenaming ? (
            <form
              noValidate
              onSubmit={submitRename}
              className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-start"
            >
              <McInput
                // Opened on purpose by the Rename button, so focus goes straight to the field.
                ref={focusOnMount}
                aria-label={`New name for ${phase.name}`}
                maxLength={NAME_MAX}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    closeRename()
                  }
                }}
                error={error}
                className="min-w-0 flex-1"
              />
              <div className="flex gap-2">
                <McButton
                  type="submit"
                  disabled={renamePhase.isPending}
                  className="min-h-11"
                >
                  {renamePhase.isPending ? 'Saving…' : 'Save'}
                </McButton>
                <McButton
                  type="button"
                  variant="secondary"
                  onClick={closeRename}
                  className="min-h-11"
                >
                  Cancel
                </McButton>
              </div>
            </form>
          ) : (
            <span className="paragraph-md min-w-0 flex-1 break-words text-foreground">
              {phase.name}
            </span>
          )}
        </div>

        {!isRenaming && (
          <div className="flex gap-1 self-end sm:self-auto">
            <McButton
              variant="tertiary"
              size="sm"
              icon="only"
              iconDefinition={<ArrowUp aria-hidden="true" />}
              ref={upRef}
              aria-label={`Move ${phase.name} up`}
              disabled={index === 0}
              onClick={() => onMove(index - 1, 'up')}
              className="min-h-11 min-w-11"
            />
            <McButton
              variant="tertiary"
              size="sm"
              icon="only"
              iconDefinition={<ArrowDown aria-hidden="true" />}
              ref={downRef}
              aria-label={`Move ${phase.name} down`}
              disabled={index === count - 1}
              onClick={() => onMove(index + 1, 'down')}
              className="min-h-11 min-w-11"
            />
            <McButton
              variant="tertiary"
              size="sm"
              icon="only"
              iconDefinition={<Pencil aria-hidden="true" />}
              ref={renameButtonRef}
              aria-label={`Rename ${phase.name}`}
              onClick={startRename}
              className="min-h-11 min-w-11"
            />
            <McButton
              variant="tertiary"
              size="sm"
              icon="only"
              iconDefinition={<Trash2 aria-hidden="true" />}
              aria-label={`Delete ${phase.name}`}
              onClick={onDelete}
              className="min-h-11 min-w-11"
            />
          </div>
        )}
      </div>
    </li>
  )
}
