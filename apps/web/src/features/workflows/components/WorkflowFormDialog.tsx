import { useId, useState } from 'react'
import type { ComponentProps, FormEvent } from 'react'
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
import { toWorkflowError } from '../api/mappers'
import { useCreateWorkflow } from '../api/mutations'
import { useDefaultWorkflows } from '../api/queries'
import { WORKFLOW_NAME_MAX, workflowNameSchema } from '../lib/names'
import type { Workflow, WorkflowPersonType } from '../types'

const FROM_DEFAULT = 'default'
const FROM_STANDARD = 'standard'

interface WorkflowFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The event the workflow belongs to; null creates a default workflow (Settings). */
  eventId: string | null
  /** The types that may get a new workflow here (active ones; for defaults, those without one). */
  personTypes: WorkflowPersonType[]
  /** The type picked when the dialog opens, such as the one of a "no workflow yet" row. */
  initialPersonTypeId?: string
  onSaved?: (workflow: Workflow) => void
  finalFocus?: ComponentProps<typeof McDialogContent>['finalFocus']
}

export function WorkflowFormDialog({
  open,
  onOpenChange,
  ...form
}: WorkflowFormDialogProps) {
  return (
    <McDialog open={open} onOpenChange={onOpenChange}>
      <McDialogContent
        finalFocus={form.finalFocus}
        className="max-h-[calc(100dvh-2rem)] w-[min(32rem,calc(100%-2rem))] overflow-y-auto"
      >
        {/* Mounted only while open, so every opening starts empty. */}
        <WorkflowForm
          {...form}
          onDone={(saved) => {
            onOpenChange(false)
            form.onSaved?.(saved)
          }}
        />
      </McDialogContent>
    </McDialog>
  )
}

type WorkflowFormProps = Omit<
  WorkflowFormDialogProps,
  'open' | 'onOpenChange' | 'finalFocus'
> & { onDone: (saved: Workflow) => void }

function WorkflowForm({
  eventId,
  personTypes,
  initialPersonTypeId,
  onDone,
}: WorkflowFormProps) {
  const createWorkflow = useCreateWorkflow()
  // Only an event workflow starts from a default; Settings never needs the list.
  const defaults = useDefaultWorkflows()
  const [personTypeId, setPersonTypeId] = useState(
    initialPersonTypeId ?? personTypes[0]?.id ?? '',
  )
  const typeName = (id: string) =>
    personTypes.find((type) => type.id === id)?.name ?? ''
  const [name, setName] = useState(() => typeName(personTypeId))
  // The name follows the type until it is typed in.
  const [isNameTouched, setIsNameTouched] = useState(false)
  const [startFrom, setStartFrom] = useState(FROM_DEFAULT)
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({})
  const [formError, setFormError] = useState<string>()
  const typeLabelId = useId()
  const typeErrorId = useId()
  const startLabelId = useId()
  const startDescriptionId = useId()

  const source =
    eventId === null
      ? undefined
      : defaults.data?.find(
          (workflow) => workflow.personTypeId === personTypeId,
        )
  const typeItems = personTypes.map((type) => ({
    value: type.id,
    label: type.name,
  }))
  const startItems = [
    ...(source
      ? [
          {
            value: FROM_DEFAULT,
            label: `The default workflow (${source.stages.length} stages)`,
          },
        ]
      : []),
    { value: FROM_STANDARD, label: 'The standard stages' },
  ]
  const effectiveStart = source ? startFrom : FROM_STANDARD

  function changeType(next: string) {
    setPersonTypeId(next)
    if (!isNameTouched) {
      setName(typeName(next))
    }
  }

  function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    setFormError(undefined)
    const parsed = workflowNameSchema.safeParse(name)
    const nextErrors: Partial<Record<string, string>> = {}
    if (!parsed.success) {
      nextErrors.name = parsed.error.issues[0]?.message
    }
    if (!personTypeId) {
      nextErrors.personTypeId = 'Choose a person type.'
    }
    setErrors(nextErrors)
    if (!parsed.success || !personTypeId) {
      return
    }
    createWorkflow.mutate(
      {
        eventId,
        name: parsed.data,
        personTypeId,
        fromWorkflowId:
          source && effectiveStart === FROM_DEFAULT ? source.id : undefined,
      },
      {
        onSuccess: onDone,
        onError: (error) => {
          const { message, fields } = toWorkflowError(error)
          setErrors(fields)
          setFormError(message)
        },
      },
    )
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <McDialogHeader>
        <McDialogTitle>
          {eventId === null ? 'New default workflow' : 'New workflow'}
        </McDialogTitle>
        <McDialogDescription>
          {eventId === null
            ? 'A new event workflow for this person type can start from a copy of it. Later edits never change the copies.'
            : 'The steps one person type follows in this event. You edit the stages once it is created.'}
        </McDialogDescription>
      </McDialogHeader>

      {formError && (
        <McAlert
          variant="destructive"
          title="The workflow was not created"
          description={formError}
        />
      )}

      <div className="flex flex-col gap-1.5">
        <span
          id={typeLabelId}
          className="paragraph-sm font-medium text-foreground"
        >
          Person type
        </span>
        <McSelect
          items={typeItems}
          value={personTypeId}
          onValueChange={(next) => {
            if (typeof next === 'string') {
              changeType(next)
            }
          }}
        >
          <McSelectTrigger
            aria-labelledby={typeLabelId}
            aria-invalid={errors.personTypeId ? true : undefined}
            aria-describedby={errors.personTypeId ? typeErrorId : undefined}
            className="min-h-11 w-full"
          >
            <McSelectValue />
          </McSelectTrigger>
          <McSelectContent>
            {typeItems.map((item) => (
              <McSelectItem key={item.value} value={item.value}>
                {item.label}
              </McSelectItem>
            ))}
          </McSelectContent>
        </McSelect>
        {errors.personTypeId && (
          <p id={typeErrorId} className="paragraph-xs text-destructive">
            {errors.personTypeId}
          </p>
        )}
      </div>

      <McInput
        name="name"
        label="Name"
        required
        autoComplete="off"
        maxLength={WORKFLOW_NAME_MAX}
        value={name}
        onChange={(e) => {
          setIsNameTouched(true)
          setName(e.target.value)
        }}
        error={errors.name}
      />

      {eventId !== null && (
        <div className="flex flex-col gap-1.5">
          <span
            id={startLabelId}
            className="paragraph-sm font-medium text-foreground"
          >
            Start from
          </span>
          <McSelect
            items={startItems}
            value={effectiveStart}
            onValueChange={(next) => {
              if (typeof next === 'string') {
                setStartFrom(next)
              }
            }}
          >
            <McSelectTrigger
              aria-labelledby={startLabelId}
              aria-describedby={startDescriptionId}
              className="min-h-11 w-full"
            >
              <McSelectValue />
            </McSelectTrigger>
            <McSelectContent>
              {startItems.map((item) => (
                <McSelectItem key={item.value} value={item.value}>
                  {item.label}
                </McSelectItem>
              ))}
            </McSelectContent>
          </McSelect>
          <p
            id={startDescriptionId}
            className="paragraph-xs text-muted-foreground"
          >
            {effectiveStart === FROM_DEFAULT
              ? 'A copy of the default workflow of this type: later edits to the default never change it.'
              : source
                ? 'Intake, accepted and attended, plus review, waitlisted and rejected for staff and participants.'
                : 'This type has no default workflow yet, so it starts with the standard stages: intake, accepted and attended, plus review, waitlisted and rejected for staff and participants.'}
          </p>
        </div>
      )}

      <McDialogFooter className="pb-0">
        <McDialogClose
          render={
            <McButton type="button" variant="secondary" className="min-h-11">
              Cancel
            </McButton>
          }
        />
        <McButton
          type="submit"
          disabled={createWorkflow.isPending}
          className="min-h-11"
        >
          {createWorkflow.isPending ? 'Creating…' : 'Create workflow'}
        </McButton>
      </McDialogFooter>
    </form>
  )
}
