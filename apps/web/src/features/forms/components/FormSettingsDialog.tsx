import { useId, useState } from 'react'
import type { ComponentProps, FormEvent } from 'react'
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
import { toFormError, toSlug, toUpdateFormDto } from '../api/mappers'
import { useCreateForm, useUpdateForm } from '../api/mutations'
import { PURPOSE_LABELS } from '../lib/labels'
import type {
  EventForm,
  EventFormDetail,
  FormPurpose,
  FormWorkflowOption,
} from '../types'

// Same limits as the API (apps/api form.constant.ts), so most mistakes are caught before a request.
const NAME_MAX = 120
const DESCRIPTION_MAX = 2000
// The link is also the MCID webhook slug, which MCID allows from 2 to 64 characters.
const SLUG_MIN = 2
const SLUG_MAX = 64
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

// Select values are strings; this one stands for "no workflow".
const NO_WORKFLOW = 'none'

const formSettingsSchema = z
  .object({
    purpose: z.enum(['registration', 'other']),
    name: z
      .string()
      .trim()
      .min(1, 'Enter a name.')
      .max(NAME_MAX, `Keep the name under ${NAME_MAX} characters.`),
    slug: z
      .string()
      .trim()
      .min(1, 'Enter the link.')
      .min(SLUG_MIN, `Use at least ${SLUG_MIN} characters.`)
      .max(SLUG_MAX, `Keep the link under ${SLUG_MAX} characters.`)
      .regex(
        SLUG_PATTERN,
        'Use lowercase letters, digits and single dashes, for example hackathon-2026.',
      ),
    description: z
      .string()
      .trim()
      .max(
        DESCRIPTION_MAX,
        `Keep the description under ${DESCRIPTION_MAX} characters.`,
      ),
    workflowId: z.string(),
  })
  .refine(
    (values) => values.purpose !== 'registration' || values.workflowId !== '',
    { path: ['workflowId'], message: 'A registration form needs a workflow.' },
  )

type FormSettingsValues = z.input<typeof formSettingsSchema>
type FieldErrors = Partial<Record<string, string>>

interface FormSettingsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  eventId: string
  /** The form to edit; without one the dialog creates a new form. */
  form?: EventForm
  /** The event's workflows; undefined while they load. */
  workflows: FormWorkflowOption[] | undefined
  /** Called with the saved form once the API accepted it; the dialog then closes. Not called when an edit changed nothing. */
  onSaved?: (form: EventForm | EventFormDetail) => void
  finalFocus?: ComponentProps<typeof McDialogContent>['finalFocus']
}

export function FormSettingsDialog({
  open,
  onOpenChange,
  finalFocus,
  onSaved,
  ...rest
}: FormSettingsDialogProps) {
  return (
    <McDialog open={open} onOpenChange={onOpenChange}>
      <McDialogContent
        finalFocus={finalFocus}
        className="max-h-[calc(100dvh-2rem)] w-[min(36rem,calc(100%-2rem))] overflow-y-auto"
      >
        {/* Mounted only while open, so every opening starts from the form's current values. */}
        <FormSettingsForm
          {...rest}
          onDone={(saved) => {
            onOpenChange(false)
            if (saved) {
              onSaved?.(saved)
            }
          }}
        />
      </McDialogContent>
    </McDialog>
  )
}

interface FormSettingsFormProps {
  eventId: string
  form?: EventForm
  workflows: FormWorkflowOption[] | undefined
  onDone: (saved?: EventForm | EventFormDetail) => void
}

function FormSettingsForm({
  eventId,
  form,
  workflows,
  onDone,
}: FormSettingsFormProps) {
  const [values, setValues] = useState<FormSettingsValues>(() => ({
    purpose: form?.purpose ?? 'registration',
    name: form?.name ?? '',
    slug: form?.slug ?? '',
    description: form?.description ?? '',
    workflowId: form?.workflowId ?? '',
  }))
  // A new form's link follows its name until HR edits the link itself.
  const [slugTouched, setSlugTouched] = useState(form !== undefined)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string>()
  const createForm = useCreateForm(eventId)
  const updateForm = useUpdateForm()
  const isPending = createForm.isPending || updateForm.isPending
  // Once opened, the link may be shared and the schema is registered on MCID (see EventForm.schemaLocked).
  const locked = form?.schemaLocked === true
  const purposeLabelId = useId()
  const workflowLabelId = useId()
  const workflowErrorId = useId()

  function change(field: keyof FormSettingsValues, value: string) {
    setValues((current) => {
      const next = { ...current, [field]: value }
      if (field === 'name' && !slugTouched) {
        next.slug = toSlug(value)
      }
      return next
    })
  }

  const workflowItems = [
    // A registration form always targets a workflow; the others may not.
    ...(values.purpose === 'registration'
      ? []
      : [{ value: NO_WORKFLOW, label: 'No workflow' }]),
    ...(workflows ?? []).map((workflow) => ({
      value: workflow.id,
      label: workflow.name,
    })),
  ]
  // The current workflow may be missing from the list (not loaded yet, or deleted meanwhile).
  if (
    values.workflowId !== '' &&
    !workflowItems.some((item) => item.value === values.workflowId)
  ) {
    workflowItems.push({
      value: values.workflowId,
      label: workflows ? 'Unknown workflow' : 'Loading…',
    })
  }

  async function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    setFormError(undefined)

    const result = formSettingsSchema.safeParse(values)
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
      if (form) {
        // Nothing to send: the form already looks like this, so the dialog just closes.
        if (Object.keys(toUpdateFormDto(form, values)).length === 0) {
          onDone()
          return
        }
        onDone(await updateForm.mutateAsync({ form, input: values }))
      } else {
        onDone(await createForm.mutateAsync(values))
      }
    } catch (error) {
      const { message, fields } = toFormError(error)
      setFormError(message)
      setErrors(fields)
    }
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <McDialogHeader>
        <McDialogTitle>{form ? 'Form settings' : 'New form'}</McDialogTitle>
        <McDialogDescription>
          {form
            ? 'The name and description can always change. The link and workflow are fixed once the form has been opened.'
            : 'You add the fields next. People reach the form by its public link once you open it.'}
        </McDialogDescription>
      </McDialogHeader>

      {formError && (
        <McAlert
          variant="destructive"
          title={form ? 'The form was not saved' : 'The form was not created'}
          description={formError}
        />
      )}

      {/* The purpose never changes after creation. */}
      {!form && (
        <fieldset className="flex flex-col gap-1.5">
          <legend
            id={purposeLabelId}
            className="paragraph-sm mb-1.5 font-medium text-muted-foreground"
          >
            Purpose
          </legend>
          <McSelect
            items={(['registration', 'other'] as FormPurpose[]).map(
              (purpose) => ({
                value: purpose,
                label: PURPOSE_LABELS[purpose],
              }),
            )}
            value={values.purpose}
            onValueChange={(value) =>
              setValues((current) => ({
                ...current,
                purpose: value ?? 'registration',
                // A registration form cannot keep "no workflow".
                workflowId:
                  value === 'registration' && current.workflowId === NO_WORKFLOW
                    ? ''
                    : current.workflowId,
              }))
            }
          >
            <McSelectTrigger
              aria-labelledby={purposeLabelId}
              className="min-h-11 w-full"
            >
              <McSelectValue />
            </McSelectTrigger>
            <McSelectContent>
              {(['registration', 'other'] as FormPurpose[]).map((purpose) => (
                <McSelectItem key={purpose} value={purpose}>
                  {PURPOSE_LABELS[purpose]}
                </McSelectItem>
              ))}
            </McSelectContent>
          </McSelect>
        </fieldset>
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
        name="slug"
        label="Public link"
        required
        autoComplete="off"
        maxLength={SLUG_MAX}
        disabled={locked}
        description={
          locked
            ? 'Fixed: the form has been opened, so the link may already be shared.'
            : 'The last part of the public link. Lowercase letters, digits and dashes.'
        }
        value={values.slug}
        onChange={(e) => {
          setSlugTouched(true)
          change('slug', e.target.value)
        }}
        error={errors.slug}
      />

      <div className="flex flex-col gap-1.5">
        <span
          id={workflowLabelId}
          className="paragraph-sm font-medium text-muted-foreground"
        >
          Workflow
          {values.purpose === 'registration' && (
            <span aria-hidden="true"> *</span>
          )}
        </span>
        <McSelect
          items={workflowItems}
          value={
            values.workflowId === '' && values.purpose !== 'registration'
              ? NO_WORKFLOW
              : values.workflowId === ''
                ? null
                : values.workflowId
          }
          onValueChange={(value) =>
            change(
              'workflowId',
              value === null || value === NO_WORKFLOW ? '' : value,
            )
          }
          disabled={locked || workflows === undefined}
        >
          <McSelectTrigger
            aria-labelledby={workflowLabelId}
            aria-required={values.purpose === 'registration'}
            aria-invalid={errors.workflowId ? true : undefined}
            aria-describedby={errors.workflowId ? workflowErrorId : undefined}
            className="min-h-11 w-full"
          >
            <McSelectValue placeholder="Pick a workflow" />
          </McSelectTrigger>
          <McSelectContent>
            {workflowItems.map((item) => (
              <McSelectItem key={item.value} value={item.value}>
                {item.label}
              </McSelectItem>
            ))}
          </McSelectContent>
        </McSelect>
        <p className="paragraph-sm text-muted-foreground">
          {locked
            ? 'Fixed: the form has been opened.'
            : workflows === undefined
              ? 'The workflow list is not loaded yet.'
              : workflows.length === 0
                ? 'This event has no workflow yet. Create one in the Workflows tab first.'
                : 'People who submit the form enter this workflow’s intake stage.'}
        </p>
        {errors.workflowId && (
          <p
            id={workflowErrorId}
            role="alert"
            className="paragraph-sm text-destructive"
          >
            {errors.workflowId}
          </p>
        )}
      </div>

      <McTextarea
        name="description"
        label="Description"
        description="Optional. Shown at the top of the public form."
        rows={3}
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
          {isPending ? 'Saving…' : form ? 'Save changes' : 'Create form'}
        </McButton>
      </McDialogFooter>
    </form>
  )
}
