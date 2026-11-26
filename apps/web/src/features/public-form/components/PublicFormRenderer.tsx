import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { toFieldErrors, toPublicFormFailure } from '../api/mappers'
import type { useSubmitAnswers } from '../api/mutations'
import {
  answersSchema,
  emptyAnswers,
  hasFieldErrors,
  toFieldErrors as toValidationErrors,
} from '../lib/answers'
import type {
  PublicForm,
  PublicFormAnswer,
  PublicFormAnswers,
  PublicFormFieldErrors,
} from '../types'
import { PrivacyNotice } from './PrivacyNotice'
import { PublicField } from './PublicField'
import { PublicFormNotice } from './PublicFormNotice'

interface PublicFormRendererProps {
  form: PublicForm
  /** Owned by the page: its success swaps the form for the confirmation. */
  submit: ReturnType<typeof useSubmitAnswers>
}

export function PublicFormRenderer({ form, submit }: PublicFormRendererProps) {
  const [answers, setAnswers] = useState<PublicFormAnswers>(() =>
    emptyAnswers(form),
  )
  const [errors, setErrors] = useState<PublicFormFieldErrors>({})
  const summaryRef = useRef<HTMLDivElement>(null)

  const hasErrors = hasFieldErrors(errors)
  useEffect(() => {
    if (hasErrors) {
      summaryRef.current?.focus()
    }
  }, [errors, hasErrors])

  const failure = submit.isError
    ? toPublicFormFailure(
        submit.error,
        'Something went wrong while sending your answers.',
        // A 400 while sending answers is a failed request, not an unknown form: the form is on screen.
        false,
      )
    : undefined

  // A form that closed or vanished while being filled is not an error: show the matching page instead.
  if (failure && failure.kind !== 'error') {
    return (
      <PublicFormNotice
        kind={failure.kind}
        message={failure.message}
        onRetry={
          failure.kind === 'rate-limited' ? () => submit.reset() : undefined
        }
      />
    )
  }

  const setAnswer = (key: string, value: PublicFormAnswer) => {
    setAnswers((current) => ({ ...current, [key]: value }))
    // A send failure banner goes away as soon as the answers are edited; the next submit checks them again.
    if (submit.isError) {
      submit.reset()
    }
    // A field's message goes away as soon as it is edited; the next submit checks it again.
    setErrors((current) => {
      if (current[key] === undefined) {
        return current
      }
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  // The field id matches PublicField, so the summary's link focuses what it names.
  const focusField = (key: string) => {
    const target = document.getElementById(`field-${key}`)
    // A choice field's id is on its fieldset: focus its first control, so the browser shows a focus ring.
    if (target instanceof HTMLFieldSetElement) {
      target.querySelector<HTMLElement>('input, button')?.focus()
      return
    }
    target?.focus()
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const result = answersSchema(form.fields).safeParse(answers)
    if (!result.success) {
      setErrors(toValidationErrors(result.error))
      return
    }
    setErrors({})
    // Submit what passed validation, so a stale answer for a field the definition no longer has never leaves.
    submit.mutate(result.data, {
      onError: (error) => {
        const fieldErrors = toFieldErrors(error)
        if (hasFieldErrors(fieldErrors)) {
          setErrors(fieldErrors)
        }
      },
    })
  }

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 shadow-xs sm:p-6">
      <header className="flex flex-col gap-1">
        <h1 className="header-sm break-words text-foreground">{form.name}</h1>
        {form.description && (
          <p className="paragraph-sm break-words whitespace-pre-line text-muted-foreground">
            {form.description}
          </p>
        )}
      </header>

      {hasErrors && (
        <div
          ref={summaryRef}
          tabIndex={-1}
          role="alert"
          aria-labelledby="public-form-error-summary"
          className="rounded-lg border border-destructive bg-destructive/10 p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destructive"
        >
          <p
            id="public-form-error-summary"
            className="paragraph-sm font-semibold text-destructive"
          >
            Check the highlighted fields
          </p>
          <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
            {form.fields
              .filter((field) => errors[field.key] !== undefined)
              .map((field) => (
                <li key={field.key} className="paragraph-sm text-destructive">
                  <a
                    href={`#field-${field.key}`}
                    onClick={(event) => {
                      event.preventDefault()
                      focusField(field.key)
                    }}
                    className="underline underline-offset-2"
                  >
                    {field.label}: {errors[field.key]}
                  </a>
                </li>
              ))}
          </ul>
        </div>
      )}

      {/* Field errors have their own summary and inline messages; this is for a failure with no field to point at. */}
      {failure && !hasErrors && (
        <McAlert
          variant="destructive"
          title="Your answers were not sent"
          description={`${failure.message} Your answers are still in the form; send them again.`}
        />
      )}

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        {form.fields.length === 0 ? (
          <p className="paragraph-sm text-muted-foreground">
            This form has no fields yet.
          </p>
        ) : (
          form.fields.map((field) => (
            <PublicField
              key={field.id}
              field={field}
              value={answers[field.key] ?? ''}
              error={errors[field.key]}
              onChange={(value) => setAnswer(field.key, value)}
            />
          ))
        )}

        <div className="flex flex-col gap-2">
          <McButton
            type="submit"
            size="lg"
            isLoading={submit.isPending}
            disabled={form.fields.length === 0}
            className="min-h-11 w-full sm:w-auto"
          >
            Send my answers
          </McButton>
          {submit.isPending && (
            <output className="paragraph-sm text-muted-foreground">
              Sending your answers…
            </output>
          )}
        </div>

        <PrivacyNotice />
      </form>
    </div>
  )
}
