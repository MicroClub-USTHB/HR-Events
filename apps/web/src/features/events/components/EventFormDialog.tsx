import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { z } from 'zod'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import {
  McDialog,
  McDialogClose,
  McDialogContent,
  McDialogDescription,
  McDialogFooter,
  McDialogHeader,
  McDialogTitle,
} from '@/shared/components/ui/mc-dialog'
import { McInput } from '@/shared/components/ui/mc-input'
import {
  McSelect,
  McSelectContent,
  McSelectItem,
  McSelectTrigger,
  McSelectValue,
} from '@/shared/components/ui/mc-select'
import { McTextarea } from '@/shared/components/ui/mc-textarea'
import { fromDateTimeInputValue, toDateTimeInputValue } from '@/shared/lib/date'
import { toEventError } from '../api/mappers'
import { useCreateEvent, useUpdateEvent } from '../api/mutations'
import type {
  CreateEventInput,
  EventPhase,
  HrEvent,
  UpdateEventInput,
} from '../types'

// Same limits as the API (apps/api event.constant.ts), so most mistakes are caught before a request.
const NAME_MAX = 120
const LOCATION_MAX = 200
const DESCRIPTION_MAX = 4000

// Select values are strings; this one stands for "no phase".
const NO_PHASE = 'none'

const dateTime = (missing: string) =>
  z.string().transform((value, ctx) => {
    const date = fromDateTimeInputValue(value)
    if (!date) {
      ctx.addIssue({ code: 'custom', message: missing })
      return z.NEVER
    }
    return date
  })

const eventFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Enter a name.')
      .max(NAME_MAX, `Keep the name under ${NAME_MAX} characters.`),
    location: z
      .string()
      .trim()
      .min(1, 'Enter a location.')
      .max(LOCATION_MAX, `Keep the location under ${LOCATION_MAX} characters.`),
    startsAt: dateTime('Choose when the event starts.'),
    endsAt: dateTime('Choose when the event ends.'),
    description: z
      .string()
      .trim()
      .max(
        DESCRIPTION_MAX,
        `Keep the description under ${DESCRIPTION_MAX} characters.`,
      ),
    phaseId: z.string(),
  })
  .refine((values) => values.endsAt > values.startsAt, {
    path: ['endsAt'],
    message: 'The end must be after the start.',
  })

type EventFormValues = z.input<typeof eventFormSchema>
type ParsedEventForm = z.output<typeof eventFormSchema>
type FieldErrors = Partial<Record<string, string>>

function initialValues(event?: HrEvent): EventFormValues {
  return {
    name: event?.name ?? '',
    location: event?.location ?? '',
    startsAt: event ? toDateTimeInputValue(event.startsAt) : '',
    endsAt: event ? toDateTimeInputValue(event.endsAt) : '',
    description: event?.description ?? '',
    phaseId: event?.phaseId ?? NO_PHASE,
  }
}

function toCreateInput(parsed: ParsedEventForm): CreateEventInput {
  const { phaseId, ...rest } = parsed
  return { ...rest, ...(phaseId === NO_PHASE ? {} : { phaseId }) }
}

// An edit sends only what changed (see UpdateEventInput).
function toChanges(event: HrEvent, parsed: ParsedEventForm): UpdateEventInput {
  const changes: UpdateEventInput = {}
  if (parsed.name !== event.name) {
    changes.name = parsed.name
  }
  if (parsed.location !== event.location) {
    changes.location = parsed.location
  }
  if (parsed.description !== event.description) {
    changes.description = parsed.description
  }
  if (parsed.startsAt.getTime() !== event.startsAt.getTime()) {
    changes.startsAt = parsed.startsAt
  }
  if (parsed.endsAt.getTime() !== event.endsAt.getTime()) {
    changes.endsAt = parsed.endsAt
  }
  if (parsed.phaseId !== NO_PHASE && parsed.phaseId !== event.phaseId) {
    changes.phaseId = parsed.phaseId
  }
  return changes
}

interface EventFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Undefined while the phase list is loading or failed to load: the phase then stays as it is. */
  phases: EventPhase[] | undefined
  /** The event to edit; without one the dialog creates a new event. */
  event?: HrEvent
  /** Called with the saved event once the API accepted it; the dialog then closes. */
  onSaved?: (event: HrEvent) => void
}

export function EventFormDialog({
  open,
  onOpenChange,
  phases,
  event,
  onSaved,
}: EventFormDialogProps) {
  return (
    <McDialog open={open} onOpenChange={onOpenChange}>
      <McDialogContent className="max-h-[calc(100dvh-2rem)] w-[min(36rem,calc(100%-2rem))] overflow-y-auto">
        {/* Mounted only while open, so every opening starts from the event's current values. */}
        <EventForm
          phases={phases}
          event={event}
          onSaved={(saved) => {
            onOpenChange(false)
            onSaved?.(saved)
          }}
        />
      </McDialogContent>
    </McDialog>
  )
}

interface EventFormProps {
  phases: EventPhase[] | undefined
  event?: HrEvent
  onSaved: (event: HrEvent) => void
}

function EventForm({ phases, event, onSaved }: EventFormProps) {
  const [values, setValues] = useState(() => initialValues(event))
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string>()
  const createEvent = useCreateEvent()
  const updateEvent = useUpdateEvent()
  const isPending = createEvent.isPending || updateEvent.isPending
  const phaseLabelId = useId()
  const phaseErrorId = useId()

  // An event's phase can be changed but not cleared (the API takes no null),
  // so "No phase" is offered only while the event has none.
  const phaseItems = [
    ...(event?.phaseId ? [] : [{ value: NO_PHASE, label: 'No phase' }]),
    ...(phases ?? []).map((phase) => ({ value: phase.id, label: phase.name })),
  ]
  // The current phase may be missing from the list (not loaded yet, or deleted meanwhile).
  if (!phaseItems.some((item) => item.value === values.phaseId)) {
    phaseItems.push({
      value: values.phaseId,
      label: phases ? 'Unknown phase' : 'Loading…',
    })
  }

  function change(field: keyof EventFormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
  }

  async function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    setFormError(undefined)

    const result = eventFormSchema.safeParse(values)
    if (!result.success) {
      const { fieldErrors } = z.flattenError(result.error)
      setErrors(
        Object.fromEntries(
          Object.entries(fieldErrors).map(([field, messages]) => [
            field,
            messages?.[0],
          ]),
        ),
      )
      return
    }
    setErrors({})

    try {
      if (event) {
        const changes = toChanges(event, result.data)
        // Nothing to send: the event already looks like this.
        onSaved(
          Object.keys(changes).length === 0
            ? event
            : await updateEvent.mutateAsync({ id: event.id, changes }),
        )
      } else {
        onSaved(await createEvent.mutateAsync(toCreateInput(result.data)))
      }
    } catch (error) {
      const { message, fields } = toEventError(error)
      setFormError(message)
      setErrors(fields)
    }
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <McDialogHeader>
        <McDialogTitle>{event ? 'Edit the event' : 'New event'}</McDialogTitle>
        <McDialogDescription>
          Dates and times are in Algiers time.
        </McDialogDescription>
      </McDialogHeader>

      {formError && (
        <McAlert
          variant="destructive"
          title={
            event ? 'The event was not saved' : 'The event was not created'
          }
          description={formError}
        />
      )}

      <McInput
        name="name"
        label="Name"
        required
        autoComplete="off"
        maxLength={NAME_MAX}
        value={values.name}
        onChange={(e) => change('name', e.target.value)}
        error={errors.name}
      />
      <McInput
        name="location"
        label="Location"
        required
        maxLength={LOCATION_MAX}
        value={values.location}
        onChange={(e) => change('location', e.target.value)}
        error={errors.location}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <McInput
          name="startsAt"
          type="datetime-local"
          label="Starts"
          required
          value={values.startsAt}
          onChange={(e) => change('startsAt', e.target.value)}
          error={errors.startsAt}
        />
        <McInput
          name="endsAt"
          type="datetime-local"
          label="Ends"
          required
          value={values.endsAt}
          onChange={(e) => change('endsAt', e.target.value)}
          error={errors.endsAt}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <span
          id={phaseLabelId}
          className="paragraph-sm font-medium text-muted-foreground"
        >
          Phase
        </span>
        <McSelect
          items={phaseItems}
          value={values.phaseId}
          onValueChange={(value) => change('phaseId', value ?? NO_PHASE)}
          disabled={phases === undefined}
        >
          <McSelectTrigger
            aria-labelledby={phaseLabelId}
            aria-invalid={errors.phaseId ? true : undefined}
            aria-describedby={errors.phaseId ? phaseErrorId : undefined}
            className="min-h-11 w-full"
          >
            <McSelectValue />
          </McSelectTrigger>
          <McSelectContent>
            {phaseItems.map((item) => (
              <McSelectItem key={item.value} value={item.value}>
                {item.label}
              </McSelectItem>
            ))}
          </McSelectContent>
        </McSelect>
        {phases === undefined && (
          <p className="paragraph-sm text-muted-foreground">
            The phase list is not loaded, so the phase stays as it is.
          </p>
        )}
        {errors.phaseId && (
          <p
            id={phaseErrorId}
            role="alert"
            className="paragraph-sm text-destructive"
          >
            {errors.phaseId}
          </p>
        )}
      </div>

      <McTextarea
        name="description"
        label="Description"
        description="Optional."
        rows={4}
        maxLength={DESCRIPTION_MAX}
        value={values.description}
        onChange={(e) => change('description', e.target.value)}
        error={errors.description}
      />

      <McDialogFooter className="pb-0">
        <McDialogClose
          render={
            <McButton type="button" variant="secondary" className="min-h-11">
              Cancel
            </McButton>
          }
        />
        <McButton type="submit" disabled={isPending} className="min-h-11">
          {isPending ? 'Saving…' : event ? 'Save changes' : 'Create event'}
        </McButton>
      </McDialogFooter>
    </form>
  )
}
