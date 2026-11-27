import { Plus, Trash2, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { z } from 'zod'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { McInput } from '@/shared/components/ui/mc-input'
import {
  McSelect,
  McSelectContent,
  McSelectItem,
  McSelectTrigger,
  McSelectValue,
} from '@/shared/components/ui/mc-select'
import { McTextarea } from '@/shared/components/ui/mc-textarea'
import { toast } from '@/shared/components/ui/mc-sonner'
import {
  DISCORD_FIELD_KEY,
  isChoiceType,
  toFieldKey,
  toFormError,
} from '../api/mappers'
import {
  useCreateFormField,
  useDeleteFormField,
  useUpdateFormField,
} from '../api/mutations'
import {
  DISABLED_FIELD_TYPES,
  FIELD_TYPE_LABELS,
  FIELD_TYPES,
} from '../lib/labels'
import {
  limitIssues,
  limitKind,
  limitsFromSettings,
  settingsFromLimits,
} from '../lib/limits'
import type { Limits } from '../lib/limits'
import type { EventFormDetail, FormField, FormFieldType } from '../types'

// Same limits as the API (apps/api form.constant.ts), so most mistakes are caught before a request.
const LABEL_MAX = 200
const HELP_MAX = 1000
const KEY_MAX = 50
const KEY_PATTERN = /^[a-z_][a-z0-9_]*$/
// Keys the platform owns: discord_id is on every form, client_ref is added to every MCID schema.
const RESERVED_KEYS = [DISCORD_FIELD_KEY, 'client_ref']

const REQUIRED = 'required'
const OPTIONAL = 'optional'

interface FieldValues {
  type: FormFieldType
  key: string
  label: string
  helpText: string
  required: boolean
  options: string[]
  limits: Limits
}

function fieldSchema(takenKeys: string[], isNew: boolean) {
  return z
    .object({
      type: z.string(),
      key: isNew
        ? z
            .string()
            .trim()
            .min(1, 'Enter a key.')
            .max(KEY_MAX, `Keep the key under ${KEY_MAX} characters.`)
            .regex(
              KEY_PATTERN,
              'Use lowercase letters, digits and underscores, not starting with a digit.',
            )
            .refine(
              (key) => !RESERVED_KEYS.includes(key),
              'This key is reserved by the platform.',
            )
            .refine(
              (key) => !takenKeys.includes(key),
              'Another field of this form already uses this key.',
            )
        : z.string(),
      label: z
        .string()
        .trim()
        .min(1, 'Enter a label.')
        .max(LABEL_MAX, `Keep the label under ${LABEL_MAX} characters.`),
      helpText: z
        .string()
        .trim()
        .max(HELP_MAX, `Keep the help text under ${HELP_MAX} characters.`),
      required: z.boolean(),
      options: z.array(z.string()),
      limits: z.object({
        min: z.string(),
        max: z.string(),
        minLength: z.string(),
        maxLength: z.string(),
        integer: z.boolean(),
      }),
    })
    .superRefine((values, ctx) => {
      for (const [name, message] of Object.entries(
        limitIssues(values.type as FormFieldType, values.limits),
      )) {
        ctx.addIssue({ code: 'custom', path: ['limits', name], message })
      }
      if (!isChoiceType(values.type as FormFieldType)) {
        return
      }
      const options = values.options
        .map((option) => option.trim())
        .filter((option) => option !== '')
      if (options.length < 2) {
        ctx.addIssue({
          code: 'custom',
          path: ['options'],
          message: 'A choice field needs at least two options.',
        })
      } else if (new Set(options).size !== options.length) {
        ctx.addIssue({
          code: 'custom',
          path: ['options'],
          message: 'Each option must be different.',
        })
      }
    })
}

type FieldErrors = Partial<Record<string, string>>

interface FormFieldEditorProps {
  form: EventFormDetail
  /** The field to edit; without one the editor adds a new field. */
  field?: FormField
  /** False for members without events.create, or an archived form: everything is read-only. */
  editable: boolean
  /** Called after a save or a delete with the field to select next (none after a delete). */
  onDone: (field?: FormField) => void
  /** A team field fits a registration form for participants, once per form. */
  teamAllowed?: boolean
}

// The editor panel of the builder (scope S7). Keyed by the field id, so switching fields starts fresh.
export function FormFieldEditor({
  form,
  field,
  editable,
  onDone,
  teamAllowed = false,
}: FormFieldEditorProps) {
  const isNew = field === undefined
  const [values, setValues] = useState<FieldValues>(() => ({
    type: field?.type ?? 'short_text',
    key: field?.key ?? '',
    label: field?.label ?? '',
    helpText: field?.helpText ?? '',
    required: field?.required ?? false,
    options: field ? [...field.options] : ['', ''],
    limits: limitsFromSettings(field?.settings ?? null),
  }))
  // Options have no id of their own: each input gets a stable React key that follows it when another is removed.
  const [optionKeys, setOptionKeys] = useState(() =>
    values.options.map(() => crypto.randomUUID()),
  )
  // Removing an option removes the button that had focus: the option now in its place (or the last one) takes it.
  const optionsRef = useRef<HTMLFieldSetElement>(null)
  const focusOption = useRef<number>(undefined)
  useEffect(() => {
    if (focusOption.current === undefined) {
      return
    }
    const inputs = optionsRef.current?.querySelectorAll('input')
    inputs?.[Math.min(focusOption.current, inputs.length - 1)]?.focus()
    focusOption.current = undefined
  })
  // A new field's key follows its label until HR edits the key itself.
  const [keyTouched, setKeyTouched] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string>()
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const createField = useCreateFormField(form.id)
  const updateField = useUpdateFormField(form.id)
  const deleteField = useDeleteFormField(form.id)
  const isPending = createField.isPending || updateField.isPending
  const headingId = useId()
  const typeLabelId = useId()
  const answerLabelId = useId()
  const optionsErrorId = useId()

  // An opened form's schema is registered on MCID: new fields, options and making a field required are refused;
  // the label, the help text and relaxing a field to optional still work.
  const locked = form.schemaLocked
  const readOnly = !editable || (isNew && locked)
  const canRequire = !locked || field?.required === true
  const isChoice = isChoiceType(values.type)

  function change<K extends keyof FieldValues>(name: K, value: FieldValues[K]) {
    setValues((current) => {
      const next = { ...current, [name]: value }
      if (name === 'label' && isNew && !keyTouched) {
        next.key = toFieldKey(value as string)
      }
      return next
    })
  }

  function changeLimit(
    name: 'min' | 'max' | 'minLength' | 'maxLength',
    value: string,
  ) {
    setValues((current) => ({
      ...current,
      limits: { ...current.limits, [name]: value },
    }))
  }

  function changeOption(index: number, value: string) {
    change(
      'options',
      values.options.map((option, i) => (i === index ? value : option)),
    )
  }

  async function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    setFormError(undefined)

    const takenKeys = form.fields.map((current) => current.key)
    const result = fieldSchema(takenKeys, isNew).safeParse(values)
    if (!result.success) {
      const { fieldErrors } = z.flattenError(result.error)
      const found: FieldErrors = Object.fromEntries(
        Object.entries(fieldErrors).map(([name, messages]) => [
          name,
          messages?.[0],
        ]),
      )
      // A limit's message goes under its own input: `limits.min`, `limits.maxLength`...
      for (const issue of result.error.issues) {
        if (issue.path[0] === 'limits' && typeof issue.path[1] === 'string') {
          found[`limits.${issue.path[1]}`] ??= issue.message
        }
      }
      setErrors(found)
      return
    }
    setErrors({})

    const { limits, ...rest } = values
    const input = { ...rest, settings: settingsFromLimits(values.type, limits) }

    try {
      if (field) {
        const saved = await updateField.mutateAsync({ field, input })
        toast.success(`“${saved.label}” is saved.`)
        onDone(saved)
      } else {
        const saved = await createField.mutateAsync(input)
        toast.success(`“${saved.label}” is added.`)
        onDone(saved)
      }
    } catch (error) {
      const { message, fields } = toFormError(error)
      setFormError(message)
      setErrors(fields)
    }
  }

  return (
    // The properties panel, beside the field list.
    <section aria-labelledby={headingId} className="flex flex-col gap-4 p-4">
      <h2 id={headingId} className="paragraph-sm font-semibold text-foreground">
        {isNew ? 'New field' : `Field: ${field.label}`}
      </h2>

      {isNew && locked && (
        <McAlert
          variant="default"
          title="No new fields on an opened form"
          description="Its schema is registered on the MCID webhook. Create a new form to collect other answers."
        />
      )}

      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        {formError && (
          <McAlert
            variant="destructive"
            title={
              isNew ? 'The field was not added' : 'The field was not saved'
            }
            description={formError}
          />
        )}

        <div className="flex flex-col gap-1.5">
          <span
            id={typeLabelId}
            className="paragraph-sm font-medium text-muted-foreground"
          >
            Type
          </span>
          <McSelect
            items={FIELD_TYPES.map((type) => ({
              value: type,
              label: FIELD_TYPE_LABELS[type],
            }))}
            value={values.type}
            onValueChange={(value) => {
              if (value) {
                change('type', value)
              }
            }}
            // The type is fixed once the field exists (the API has no way to change it).
            disabled={readOnly || !isNew}
          >
            <McSelectTrigger
              aria-labelledby={typeLabelId}
              className="min-h-11 w-full"
            >
              <McSelectValue />
            </McSelectTrigger>
            <McSelectContent>
              {FIELD_TYPES.map((type) => (
                <McSelectItem
                  key={type}
                  value={type}
                  disabled={
                    DISABLED_FIELD_TYPES.includes(type) ||
                    (type === 'team' && !teamAllowed)
                  }
                >
                  {FIELD_TYPE_LABELS[type]}
                  {DISABLED_FIELD_TYPES.includes(type) &&
                    ' (once Micro Club ID accepts files)'}
                  {type === 'team' &&
                    !teamAllowed &&
                    ' (registration forms for participants, once per form)'}
                </McSelectItem>
              ))}
            </McSelectContent>
          </McSelect>
        </div>

        <McInput
          name="label"
          label="Label"
          required
          autoComplete="off"
          maxLength={LABEL_MAX}
          disabled={readOnly}
          value={values.label}
          onChange={(e) => change('label', e.target.value)}
          error={errors.label}
        />

        <McInput
          name="key"
          label="Key"
          required={isNew}
          autoComplete="off"
          maxLength={KEY_MAX}
          // Only the typed key is code: the label and help text stay in the interface font.
          className="[&_input]:font-mono"
          disabled={readOnly || !isNew}
          description={
            isNew
              ? 'The name Micro Club ID stores the answer under. Fixed once the field is added.'
              : 'Fixed: answers are stored under this name.'
          }
          value={values.key}
          onChange={(e) => {
            setKeyTouched(true)
            change('key', e.target.value)
          }}
          error={errors.key}
        />

        <McTextarea
          name="helpText"
          label="Help text"
          description="Optional. Shown under the question."
          rows={2}
          maxLength={HELP_MAX}
          disabled={readOnly}
          value={values.helpText}
          onChange={(e) => change('helpText', e.target.value)}
          error={errors.helpText}
        />

        {limitKind(values.type) && (
          <fieldset className="flex flex-col gap-3">
            <legend className="paragraph-sm mb-1.5 font-medium text-muted-foreground">
              Limits
            </legend>
            {limitKind(values.type) === 'text' && (
              <div className="grid grid-cols-2 gap-3">
                <McInput
                  name="minLength"
                  label="Fewest characters"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  disabled={readOnly || locked}
                  value={values.limits.minLength}
                  onChange={(e) => changeLimit('minLength', e.target.value)}
                  error={errors['limits.minLength']}
                />
                <McInput
                  name="maxLength"
                  label="Most characters"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  disabled={readOnly || locked}
                  value={values.limits.maxLength}
                  onChange={(e) => changeLimit('maxLength', e.target.value)}
                  error={errors['limits.maxLength']}
                />
              </div>
            )}
            {limitKind(values.type) === 'number' && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <McInput
                    name="min"
                    label="Smallest"
                    type="number"
                    inputMode="decimal"
                    step="any"
                    disabled={readOnly || locked}
                    value={values.limits.min}
                    onChange={(e) => changeLimit('min', e.target.value)}
                    error={errors['limits.min']}
                  />
                  <McInput
                    name="max"
                    label="Largest"
                    type="number"
                    inputMode="decimal"
                    step="any"
                    disabled={readOnly || locked}
                    value={values.limits.max}
                    onChange={(e) => changeLimit('max', e.target.value)}
                    error={errors['limits.max']}
                  />
                </div>
                <label className="paragraph-sm flex min-h-11 items-center gap-3 text-foreground">
                  <input
                    type="checkbox"
                    checked={values.limits.integer}
                    disabled={readOnly || locked}
                    onChange={(e) =>
                      setValues((current) => ({
                        ...current,
                        limits: {
                          ...current.limits,
                          integer: e.target.checked,
                        },
                      }))
                    }
                    className="size-4 shrink-0 accent-primary"
                  />
                  Whole numbers only
                </label>
              </>
            )}
            {limitKind(values.type) === 'date' && (
              <div className="grid grid-cols-2 gap-3">
                <McInput
                  name="min"
                  label="Earliest day"
                  type="date"
                  disabled={readOnly || locked}
                  value={values.limits.min}
                  onChange={(e) => changeLimit('min', e.target.value)}
                  error={errors['limits.min']}
                />
                <McInput
                  name="max"
                  label="Latest day"
                  type="date"
                  disabled={readOnly || locked}
                  value={values.limits.max}
                  onChange={(e) => changeLimit('max', e.target.value)}
                  error={errors['limits.max']}
                />
              </div>
            )}
            {locked && (
              <p className="paragraph-sm text-muted-foreground">
                Fixed: the limits are registered on the MCID webhook.
              </p>
            )}
          </fieldset>
        )}

        <div className="flex flex-col gap-1.5">
          <span
            id={answerLabelId}
            className="paragraph-sm font-medium text-muted-foreground"
          >
            Answer
          </span>
          <McSelect
            items={[
              { value: REQUIRED, label: 'Required' },
              { value: OPTIONAL, label: 'Optional' },
            ]}
            value={values.required ? REQUIRED : OPTIONAL}
            onValueChange={(value) => change('required', value === REQUIRED)}
            disabled={readOnly}
          >
            <McSelectTrigger
              aria-labelledby={answerLabelId}
              className="min-h-11 w-full"
            >
              <McSelectValue />
            </McSelectTrigger>
            <McSelectContent>
              <McSelectItem value={REQUIRED} disabled={!canRequire}>
                Required
              </McSelectItem>
              <McSelectItem value={OPTIONAL}>Optional</McSelectItem>
            </McSelectContent>
          </McSelect>
          {!canRequire && (
            <p className="paragraph-sm text-muted-foreground">
              An optional field of an opened form cannot become required.
            </p>
          )}
        </div>

        {isChoice && (
          <fieldset
            ref={optionsRef}
            className="flex flex-col gap-2"
            aria-describedby={errors.options ? optionsErrorId : undefined}
          >
            <legend className="paragraph-sm mb-1.5 font-medium text-muted-foreground">
              Options
            </legend>
            {values.options.map((option, index) => (
              <div key={optionKeys[index]} className="flex items-end gap-2">
                <McInput
                  name={`option-${index + 1}`}
                  aria-label={`Option ${index + 1}`}
                  autoComplete="off"
                  disabled={readOnly || locked}
                  value={option}
                  onChange={(e) => changeOption(index, e.target.value)}
                  className="flex-1"
                />
                {!readOnly && !locked && (
                  <McButton
                    type="button"
                    variant="tertiary"
                    size="sm"
                    icon="only"
                    iconDefinition={<X aria-hidden="true" />}
                    aria-label={`Remove option ${index + 1}`}
                    onClick={() => {
                      setOptionKeys((keys) =>
                        keys.filter((_, i) => i !== index),
                      )
                      focusOption.current = index
                      change(
                        'options',
                        values.options.filter((_, i) => i !== index),
                      )
                    }}
                    className="min-h-11 min-w-11"
                  />
                )}
              </div>
            ))}
            {!readOnly && !locked && (
              <McButton
                type="button"
                variant="secondary"
                icon="leading"
                iconDefinition={<Plus aria-hidden="true" />}
                onClick={() => {
                  setOptionKeys((keys) => [...keys, crypto.randomUUID()])
                  change('options', [...values.options, ''])
                }}
                className="min-h-11 self-start"
              >
                Add option
              </McButton>
            )}
            {locked && (
              <p className="paragraph-sm text-muted-foreground">
                Fixed: the options are registered on the MCID webhook.
              </p>
            )}
            {errors.options && (
              <p
                id={optionsErrorId}
                role="alert"
                className="paragraph-sm text-destructive"
              >
                {errors.options}
              </p>
            )}
          </fieldset>
        )}

        {!readOnly && (
          <div className="flex flex-wrap justify-between gap-2">
            {field && !field.reserved && !locked ? (
              <McButton
                type="button"
                variant="tertiary"
                icon="leading"
                iconDefinition={<Trash2 aria-hidden="true" />}
                onClick={() => setIsDeleteOpen(true)}
                className="min-h-11"
              >
                Delete field
              </McButton>
            ) : (
              <span />
            )}
            <McButton type="submit" disabled={isPending} className="min-h-11">
              {isPending ? 'Saving…' : isNew ? 'Add field' : 'Save field'}
            </McButton>
          </div>
        )}
        {field?.reserved && (
          <p className="paragraph-sm text-muted-foreground">
            The Discord ID field belongs to every form and cannot be deleted. It
            is required when the workflow is for staff or participants.
          </p>
        )}
      </form>

      {field && (
        <ConfirmDialog
          open={isDeleteOpen}
          onOpenChange={(open) => {
            setIsDeleteOpen(open)
            deleteField.reset()
          }}
          title={`Delete “${field.label}”?`}
          description="The field leaves the form. This cannot be undone."
          confirmLabel="Delete"
          onConfirm={() =>
            deleteField.mutate(field.id, {
              onSuccess: () => {
                setIsDeleteOpen(false)
                toast.success(`“${field.label}” is deleted.`)
                onDone()
              },
            })
          }
          isPending={deleteField.isPending}
          error={
            deleteField.isError
              ? toFormError(deleteField.error).message
              : undefined
          }
        />
      )}
    </section>
  )
}
