import { Eye } from 'lucide-react'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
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
import { formatVariable, toEmailTemplateError } from '../api/mappers'
import {
  useCreateEmailTemplate,
  usePreviewEmailTemplate,
  useUpdateEmailTemplate,
} from '../api/mutations'
import { KIND_LABELS, personTypeLabel, personTypePhrase } from '../lib/labels'
import { templateTextSchema } from '../lib/template-form'
import {
  BODY_MAX,
  SUBJECT_MAX,
  findUnknownVariables,
  insertAt,
} from '../lib/variables'
import type {
  EditorTarget,
  EmailTemplate,
  PersonTypeOption,
  TemplateVariable,
} from '../types'
import { TemplatePreviewPanel } from './TemplatePreviewPanel'
import { VariablePicker } from './VariablePicker'

interface TemplateEditorDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Kept by the caller after closing, so the dialog keeps its text during the exit animation. */
  target: EditorTarget | undefined
  personTypes: readonly PersonTypeOption[] | undefined
  /** Called once the API saved the template; the dialog then closes. */
  onSaved?: (template: EmailTemplate, created: boolean) => void
}

export function TemplateEditorDialog({
  open,
  onOpenChange,
  target,
  personTypes,
  onSaved,
}: TemplateEditorDialogProps) {
  return (
    <McDialog open={open} onOpenChange={onOpenChange}>
      <McDialogContent className="max-h-[calc(100dvh-2rem)] w-[min(44rem,calc(100%-2rem))] overflow-y-auto">
        {/* Mounted only while open, so every opening starts from the target's text. */}
        {target && (
          <TemplateEditor
            target={target}
            personTypes={personTypes}
            onSaved={(template, created) => {
              onOpenChange(false)
              onSaved?.(template, created)
            }}
          />
        )}
      </McDialogContent>
    </McDialog>
  )
}

type Field = 'subject' | 'body'

// Select values are strings; this one stands for "every person type".
const ALL_TYPES = 'all'

interface TemplateEditorProps {
  target: EditorTarget
  personTypes: readonly PersonTypeOption[] | undefined
  onSaved: (template: EmailTemplate, created: boolean) => void
}

function TemplateEditor({ target, personTypes, onSaved }: TemplateEditorProps) {
  const existing = target.mode === 'create' ? undefined : target.template
  const readOnly = target.mode === 'view'
  const kind =
    existing?.kind ?? (target.mode === 'create' ? target.kind : 'accepted')
  const eventId =
    target.mode === 'create' ? target.eventId : (existing?.eventId ?? null)
  const initialFor = (typeId: string | null) =>
    existing ??
    (target.mode === 'create' ? target.initialFor?.(typeId) : undefined)
  const firstType =
    target.mode === 'create'
      ? (target.choices[0] ?? null)
      : (existing?.personTypeId ?? null)
  const initial = initialFor(firstType)

  const [subject, setSubject] = useState(initial?.subject ?? '')
  const [body, setBody] = useState(initial?.body ?? '')
  const [personTypeId, setPersonTypeId] = useState<string | null>(firstType)
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [formError, setFormError] = useState<string>()

  const createTemplate = useCreateEmailTemplate()
  const updateTemplate = useUpdateEmailTemplate()
  const previewTemplate = usePreviewEmailTemplate()
  const isSaving = createTemplate.isPending || updateTemplate.isPending
  // The text the shown preview was made from: once the text changes, the preview is out of date.
  const [previewedText, setPreviewedText] = useState<string>()

  const subjectRef = useRef<HTMLInputElement>(null)
  const bodyRef = useRef<HTMLTextAreaElement>(null)
  // The picker inserts into the field focused last (the body until the subject is focused).
  const lastField = useRef<Field>('body')
  // Where the caret goes once an inserted variable is on screen.
  const pendingCaret = useRef<{ field: Field; position: number }>(undefined)
  const typeLabelId = useId()

  useLayoutEffect(() => {
    const caret = pendingCaret.current
    if (!caret) {
      return
    }
    pendingCaret.current = undefined
    const element =
      caret.field === 'subject' ? subjectRef.current : bodyRef.current
    element?.focus()
    element?.setSelectionRange(caret.position, caret.position)
  })

  const unknown = findUnknownVariables([subject, body], kind)
  const unknownMessage =
    unknown.length > 0
      ? `Not allowed in this email: ${unknown.map(formatVariable).join(', ')}. Use the buttons above.`
      : undefined
  const currentText = JSON.stringify([subject, body])
  const preview =
    previewTemplate.data && previewedText === currentText
      ? previewTemplate.data
      : undefined

  // Text not edited yet follows the chosen type, so it starts from what that type gets now.
  function changeType(value: string | null) {
    const next = value === ALL_TYPES || value === null ? null : value
    const before = initialFor(personTypeId)
    if (subject === (before?.subject ?? '') && body === (before?.body ?? '')) {
      const after = initialFor(next)
      setSubject(after?.subject ?? '')
      setBody(after?.body ?? '')
    }
    setPersonTypeId(next)
  }

  function insert(variable: TemplateVariable) {
    const field = lastField.current
    const element = field === 'subject' ? subjectRef.current : bodyRef.current
    const text = field === 'subject' ? subject : body
    const start = element?.selectionStart ?? text.length
    const end = element?.selectionEnd ?? start
    const next = insertAt(text, start, end, formatVariable(variable))
    pendingCaret.current = { field, position: next.caret }
    if (field === 'subject') {
      setSubject(next.text)
    } else {
      setBody(next.text)
    }
  }

  function showPreview() {
    setPreviewedText(currentText)
    const typeName =
      personTypeId === null
        ? undefined
        : personTypes?.find(({ id }) => id === personTypeId)?.name
    previewTemplate.mutate({
      kind,
      subject,
      body,
      eventId,
      ...(typeName ? { sample: { personType: typeName } } : {}),
    })
  }

  async function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    if (readOnly) {
      return
    }
    setFormError(undefined)

    const parsed = templateTextSchema.safeParse({ subject, body })
    if (!parsed.success || unknownMessage) {
      const fieldErrors: Partial<Record<Field, string>> = {}
      for (const issue of parsed.success ? [] : parsed.error.issues) {
        const field = issue.path[0]
        if (field === 'subject' || field === 'body') {
          fieldErrors[field] ??= issue.message
        }
      }
      setErrors(fieldErrors)
      ;(fieldErrors.subject ? subjectRef : bodyRef).current?.focus()
      return
    }
    setErrors({})

    try {
      if (existing) {
        onSaved(
          await updateTemplate.mutateAsync({ id: existing.id, ...parsed.data }),
          false,
        )
      } else {
        onSaved(
          await createTemplate.mutateAsync({
            eventId,
            personTypeId,
            kind,
            ...parsed.data,
          }),
          true,
        )
      }
    } catch (failure) {
      const { message, fields } = toEmailTemplateError(failure)
      const subjectError = fields.subject
      const bodyError = fields.body
      // A message about a field shows under it only, so it is not announced twice.
      setFormError(subjectError || bodyError ? undefined : message)
      setErrors({ subject: subjectError, body: bodyError })
      ;(subjectError ? subjectRef : bodyRef).current?.focus()
    }
  }

  const scopeText = eventId === null ? 'shared default' : 'this event'
  const title = readOnly
    ? `${KIND_LABELS[kind]} email`
    : existing
      ? `Edit the ${KIND_LABELS[kind].toLowerCase()} email`
      : `New ${KIND_LABELS[kind].toLowerCase()} email`
  const typeItems =
    target.mode === 'create'
      ? target.choices.map((choice) => ({
          value: choice ?? ALL_TYPES,
          label: personTypeLabel(choice, personTypes),
        }))
      : []

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <McDialogHeader>
        <McDialogTitle>{title}</McDialogTitle>
        <McDialogDescription>
          {eventId === null
            ? 'The shared default, used by every event without its own email.'
            : 'This event’s own email. It replaces the shared default for this event only.'}{' '}
          Plain text: line breaks are kept, variables are filled in when the
          email is sent.
        </McDialogDescription>
      </McDialogHeader>

      {formError && (
        <McAlert
          variant="destructive"
          title="The email was not saved"
          description={formError}
        />
      )}

      {target.mode === 'create' ? (
        <div className="flex flex-col gap-1.5">
          <span
            id={typeLabelId}
            className="paragraph-sm font-medium text-muted-foreground"
          >
            Person type
          </span>
          <McSelect
            items={typeItems}
            value={personTypeId ?? ALL_TYPES}
            onValueChange={(value) => changeType(value)}
          >
            <McSelectTrigger
              aria-labelledby={typeLabelId}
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
        </div>
      ) : (
        <p className="paragraph-sm text-muted-foreground">
          For {personTypePhrase(personTypeId, personTypes)}, as the {scopeText}.
        </p>
      )}

      {!readOnly && <VariablePicker kind={kind} onInsert={insert} />}

      <McInput
        ref={subjectRef}
        name="subject"
        label="Subject"
        required
        readOnly={readOnly}
        autoComplete="off"
        maxLength={SUBJECT_MAX}
        value={subject}
        onFocus={() => {
          lastField.current = 'subject'
        }}
        // A pasted line break would make a second mail header: the subject stays one line.
        onChange={(event) =>
          setSubject(event.target.value.replace(/[\r\n]+/g, ' '))
        }
        error={errors.subject}
      />

      <McTextarea
        ref={bodyRef}
        name="body"
        label="Email"
        required
        readOnly={readOnly}
        rows={10}
        maxLength={BODY_MAX}
        value={body}
        onFocus={() => {
          lastField.current = 'body'
        }}
        onChange={(event) => setBody(event.target.value)}
        error={errors.body ?? unknownMessage}
        description={readOnly ? undefined : `${body.length} / ${BODY_MAX}`}
      />

      {previewTemplate.isError && previewedText === currentText && (
        <McAlert
          variant="destructive"
          title="The preview could not be made"
          description={toEmailTemplateError(previewTemplate.error).message}
        />
      )}
      {preview && <TemplatePreviewPanel preview={preview} />}
      {previewTemplate.data && !preview && !previewTemplate.isPending && (
        <p className="paragraph-sm text-muted-foreground">
          The text changed since the preview. Preview it again.
        </p>
      )}

      <McDialogFooter className="pb-0">
        <McDialogClose
          render={
            <McButton type="button" variant="secondary" className="min-h-11">
              {readOnly ? 'Close' : 'Cancel'}
            </McButton>
          }
        />
        <McButton
          type="button"
          variant="secondary"
          icon="leading"
          iconDefinition={<Eye aria-hidden="true" />}
          // The API refuses unknown variables, so there is nothing to preview until they are fixed.
          disabled={previewTemplate.isPending || unknownMessage !== undefined}
          onClick={showPreview}
          className="min-h-11"
        >
          {previewTemplate.isPending ? 'Previewing…' : 'Preview'}
        </McButton>
        {!readOnly && (
          <McButton type="submit" disabled={isSaving} className="min-h-11">
            {isSaving ? 'Saving…' : 'Save'}
          </McButton>
        )}
      </McDialogFooter>
    </form>
  )
}
