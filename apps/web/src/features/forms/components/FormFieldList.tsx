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
import type { ReactNode } from 'react'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { sortableAnnouncements } from '@/shared/lib/sortable-announcements'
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
  /** The editor of the selected field, opened under it; for a new field, at the end of the list. */
  editor?: ReactNode
}

// The builder's field list (scope S7): pick a field to edit it, drag the handle (or focus it and use
// Space + arrow keys) to reorder. The order is kept once the form has been opened, so people see a stable form
// (the API would still accept a reorder: it is not part of the MCID schema).
export function FormFieldList({
  form,
  selected,
  onSelect,
  editable,
  editor,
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
      className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id={headingId}
          className="font-display text-base font-semibold text-foreground"
        >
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
        accessibility={{
          announcements: sortableAnnouncements(
            form.fields.map((field) => field.id),
            (id) =>
              form.fields.find((field) => field.id === id)?.label ??
              'The field',
          ),
        }}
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
              >
                {selected === field.id ? editor : null}
              </SortableFieldRow>
            ))}
          </ol>
          {selected === NEW_FIELD && editor && (
            <div className="rounded-lg border border-primary/40 bg-card">
              {editor}
            </div>
          )}
        </SortableContext>
      </DndContext>
    </section>
  )
}

interface SortableFieldRowProps {
  children?: ReactNode
  field: FormField
  isSelected: boolean
  onSelect: () => void
  canReorder: boolean
  instructionsId: string
}

function SortableFieldRow({
  children,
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
        'flex flex-col rounded-lg border border-border bg-card transition-colors',
        isSelected ? 'border-primary/40' : 'hover:border-primary/30',
        isDragging && 'relative z-10 shadow-md',
      )}
    >
      <div className="flex items-stretch gap-1">
        {canReorder && (
          <McButton
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            variant="tertiary"
            size="sm"
            icon="only"
            iconDefinition={<GripVertical aria-hidden="true" />}
            aria-label={`Move ${field.label}`}
            aria-describedby={instructionsId}
            className="min-h-11 min-w-11 cursor-grab touch-none bg-transparent text-muted-foreground"
          />
        )}
        <McButton
          type="button"
          variant="tertiary"
          onClick={onSelect}
          aria-pressed={isSelected}
          className="min-h-11 min-w-0 flex-1 flex-col items-start justify-start gap-0.5 rounded-md bg-transparent px-3 py-2 text-left font-normal whitespace-normal"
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
        </McButton>
      </div>
      {children}
    </li>
  )
}
