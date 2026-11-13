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
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Plus } from 'lucide-react'
import { useId } from 'react'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { cn } from '@/shared/lib/utils'
import { toFormError } from '../api/mappers'
import { useReorderFormFields } from '../api/mutations'
import { FIELD_TYPE_LABELS } from '../lib/labels'
import { NEW_FIELD } from '../lib/selection'
import type { EventFormDetail, FormField } from '../types'

interface FormFieldListProps {
  form: EventFormDetail
  /** The field shown in the editor; `new` while a field is being added. */
  selected: string | undefined
  onSelect: (selected: string) => void
  /** False for members without events.create, or an archived form. */
  editable: boolean
}

// The builder's field list (scope S7): pick a field to edit it, drag the handle (or focus it and use
// Space + arrow keys) to reorder. The order is kept once the form has been opened, so people see a stable form
// (the API would still accept a reorder: it is not part of the MCID schema).
export function FormFieldList({
  form,
  selected,
  onSelect,
  editable,
}: FormFieldListProps) {
  const reorder = useReorderFormFields(form.id)
  const canReorder = editable && !form.schemaLocked
  const headingId = useId()
  const instructionsId = useId()
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) {
      return
    }
    const ids = form.fields.map((field) => field.id)
    const from = ids.indexOf(String(active.id))
    const to = ids.indexOf(String(over.id))
    if (from === -1 || to === -1) {
      return
    }
    reorder.mutate(arrayMove(ids, from, to))
  }

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={headingId} className="header-xs text-foreground">
          Fields
        </h2>
        {editable && !form.schemaLocked && (
          <McButton
            variant="secondary"
            icon="leading"
            iconDefinition={<Plus aria-hidden="true" />}
            onClick={() => onSelect(NEW_FIELD)}
            aria-pressed={selected === NEW_FIELD}
            className="min-h-11"
          >
            New field
          </McButton>
        )}
      </div>

      {canReorder && (
        <p id={instructionsId} className="paragraph-sm text-muted-foreground">
          Drag a handle to reorder, or focus it and press Space, the arrow keys,
          then Space again.
        </p>
      )}

      {reorder.isError && (
        <McAlert
          variant="destructive"
          title="The new order was not saved"
          description={toFormError(reorder.error).message}
        />
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={onDragEnd}
      >
        <SortableContext
          items={form.fields.map((field) => field.id)}
          strategy={verticalListSortingStrategy}
        >
          <ol className="flex flex-col gap-2">
            {form.fields.map((field) => (
              <SortableFieldRow
                key={field.id}
                field={field}
                isSelected={selected === field.id}
                onSelect={() => onSelect(field.id)}
                canReorder={canReorder}
                instructionsId={instructionsId}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
    </section>
  )
}

interface SortableFieldRowProps {
  field: FormField
  isSelected: boolean
  onSelect: () => void
  canReorder: boolean
  instructionsId: string
}

function SortableFieldRow({
  field,
  isSelected,
  onSelect,
  canReorder,
  instructionsId,
}: SortableFieldRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: field.id, disabled: !canReorder })

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'flex items-stretch gap-1 rounded-md border border-border bg-background',
        isSelected && 'border-primary bg-primary/10',
        isDragging && 'relative z-10 shadow-md',
      )}
    >
      {canReorder && (
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Move ${field.label}`}
          aria-describedby={instructionsId}
          className="flex min-h-11 min-w-11 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <GripVertical aria-hidden="true" className="size-4" />
        </button>
      )}
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={isSelected}
        className={cn(
          'flex min-h-11 min-w-0 flex-1 flex-col items-start gap-0.5 rounded-md px-3 py-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
          !canReorder && 'pl-3',
        )}
      >
        <span className="paragraph-md font-medium break-words text-foreground">
          {field.label}
          {field.required && (
            <span className="text-muted-foreground"> (required)</span>
          )}
        </span>
        <span className="paragraph-sm text-muted-foreground">
          {FIELD_TYPE_LABELS[field.type]} ·{' '}
          <span className="font-mono">{field.key}</span>
        </span>
      </button>
    </li>
  )
}
