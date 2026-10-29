import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  ListOrdered,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import type { DragEvent, FormEvent } from 'react'
import { z } from 'zod'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { McInput } from '@/shared/components/ui/mc-input'
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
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
          <div
            className="flex flex-col gap-2"
            aria-busy="true"
            aria-label="Loading the phases"
          >
            {Array.from({ length: 4 }, (_, row) => (
              <McSkeleton key={row} rectangle height={44} className="w-full" />
            ))}
          </div>
        )
      ) : (
        <PhaseEditor phases={phases.data} />
      )}
    </section>
  )
}

function PhaseEditor({ phases }: { phases: EventPhase[] }) {
  const reorder = useReorderPhases()
  const deletePhase = useDeletePhase()
  const [toDelete, setToDelete] = useState<EventPhase>()
  const [draggedId, setDraggedId] = useState<string>()
  const [dropIndex, setDropIndex] = useState<number>()
  const [announcement, setAnnouncement] = useState('')
  const [reorderError, setReorderError] = useState<string>()

  function moveTo(phase: EventPhase, index: number) {
    const current = phases.findIndex(({ id }) => id === phase.id)
    if (index < 0 || index >= phases.length || index === current) {
      return
    }
    setReorderError(undefined)
    reorder.mutate(moveId(phases, phase.id, index), {
      onError: (error) => setReorderError(toEventError(error).message),
    })
    setAnnouncement(
      `${phase.name} moved to position ${index + 1} of ${phases.length}.`,
    )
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
        setAnnouncement(`${toDelete.name} deleted.`)
        setToDelete(undefined)
      },
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <AddPhaseForm isFull={phases.length >= LIST_MAX} />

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
              onMove={(to) => moveTo(phase, to)}
              onDelete={() => {
                deletePhase.reset()
                setToDelete(phase)
              }}
            />
          ))}
        </ol>
      )}

      {/* Moves happen without focus changing, so a screen reader hears them here. */}
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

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

function AddPhaseForm({ isFull }: { isFull: boolean }) {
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
      onSuccess: () => setName(''),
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
  onMove: (index: number) => void
  onDelete: () => void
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
  onDelete,
}: PhaseRowProps) {
  const renamePhase = useRenamePhase()
  const [isRenaming, setIsRenaming] = useState(false)
  const [draft, setDraft] = useState(phase.name)
  const [error, setError] = useState<string>()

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
      setIsRenaming(false)
      return
    }
    renamePhase.mutate(
      { id: phase.id, name: parsed.data },
      {
        onSuccess: () => setIsRenaming(false),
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
          isDragged && 'opacity-50',
          isDropTarget && 'ring-2 ring-ring',
        )}
      >
        <div className="flex flex-1 items-center gap-2">
          <GripVertical
            className="size-4 shrink-0 cursor-grab text-muted-foreground"
            aria-hidden="true"
          />
          <span className="paragraph-sm w-6 shrink-0 text-muted-foreground">
            {index + 1}.
          </span>
          {isRenaming ? (
            <form
              noValidate
              onSubmit={submitRename}
              className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-start"
            >
              <McInput
                // Opened on purpose by the Rename button, so focus goes straight to the field.
                ref={(input) => input?.focus()}
                aria-label={`New name for ${phase.name}`}
                maxLength={NAME_MAX}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setIsRenaming(false)
                  }
                }}
                error={error}
                className="flex-1"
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
                  onClick={() => setIsRenaming(false)}
                  className="min-h-11"
                >
                  Cancel
                </McButton>
              </div>
            </form>
          ) : (
            <span className="flex-1 text-foreground">{phase.name}</span>
          )}
        </div>

        {!isRenaming && (
          <div className="flex gap-1 self-end sm:self-auto">
            <McButton
              variant="tertiary"
              size="sm"
              icon="only"
              iconDefinition={<ArrowUp aria-hidden="true" />}
              aria-label={`Move ${phase.name} up`}
              disabled={index === 0}
              onClick={() => onMove(index - 1)}
              className="min-h-11 min-w-11"
            />
            <McButton
              variant="tertiary"
              size="sm"
              icon="only"
              iconDefinition={<ArrowDown aria-hidden="true" />}
              aria-label={`Move ${phase.name} down`}
              disabled={index === count - 1}
              onClick={() => onMove(index + 1)}
              className="min-h-11 min-w-11"
            />
            <McButton
              variant="tertiary"
              size="sm"
              icon="only"
              iconDefinition={<Pencil aria-hidden="true" />}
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
