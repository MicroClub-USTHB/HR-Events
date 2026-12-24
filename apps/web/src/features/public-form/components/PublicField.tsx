import { McInput } from '@/shared/components/ui/mc-input'
import {
  McSelect,
  McSelectContent,
  McSelectItem,
  McSelectTrigger,
  McSelectValue,
} from '@/shared/components/ui/mc-select'
import { useState } from 'react'
import { McTextarea } from '@/shared/components/ui/mc-textarea'
import {
  DISCORD_FIELD_KEY,
  EMAIL_MAX,
  LONG_TEXT_MAX,
  SHORT_TEXT_MAX,
  TEAM_NAME_MAX,
  URL_MAX,
} from '../lib/answers'
import type { FormFieldType, PublicFormAnswer, PublicFormField } from '../types'

interface PublicFieldProps {
  field: PublicFormField
  value: PublicFormAnswer
  error: string | undefined
  onChange: (value: PublicFormAnswer) => void
}

const textValue = (value: PublicFormAnswer) =>
  typeof value === 'string' ? value : ''

const selectedValues = (value: PublicFormAnswer) =>
  Array.isArray(value) ? value : []

const inputModeFor = (field: PublicFormField) => {
  if (field.key === DISCORD_FIELD_KEY) {
    return 'numeric'
  }
  return field.type === 'email'
    ? 'email'
    : field.type === 'phone'
      ? 'tel'
      : 'text'
}

const autoCompleteFor = (field: PublicFormField) => {
  if (field.type === 'email') {
    return 'email'
  }
  return field.type === 'phone' ? 'tel' : 'off'
}

const maxLengthFor = (type: FormFieldType) => {
  if (type === 'short_text') {
    return SHORT_TEXT_MAX
  }
  if (type === 'long_text') {
    return LONG_TEXT_MAX
  }
  return type === 'email' ? EMAIL_MAX : undefined
}

function FieldLabel({ field }: { field: PublicFormField }) {
  return (
    <>
      {field.label}
      {field.required && (
        <>
          <span aria-hidden="true" className="text-destructive">
            {' '}
            *
          </span>
          <span className="sr-only"> (required)</span>
        </>
      )}
    </>
  )
}

export function PublicField({
  field,
  value,
  error,
  onChange,
}: PublicFieldProps) {
  const inputId = `field-${field.key}`
  const errorId = `${inputId}-error`
  const helpId = `${inputId}-help`
  const describedBy = error ? errorId : field.helpText ? helpId : undefined

  switch (field.type) {
    case 'long_text':
      return (
        <McTextarea
          id={inputId}
          name={field.key}
          rows={5}
          label={<FieldLabel field={field} />}
          description={field.helpText ?? undefined}
          error={error}
          required={field.required}
          maxLength={maxLengthFor(field.type)}
          value={textValue(value)}
          onChange={(event) => onChange(event.target.value)}
        />
      )

    case 'single_choice':
    case 'multiple_choice': {
      const isMultiple = field.type === 'multiple_choice'
      const chosen = selectedValues(value)
      return (
        <fieldset
          id={inputId}
          tabIndex={-1}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          className="flex flex-col gap-1.5 outline-none"
        >
          <legend className="paragraph-sm font-medium text-muted-foreground">
            <FieldLabel field={field} />
          </legend>
          {field.helpText && (
            <p id={helpId} className="paragraph-sm text-muted-foreground">
              {field.helpText}
            </p>
          )}
          {field.options.length === 0 ? (
            <p className="paragraph-sm text-muted-foreground">
              This field has no options yet.
            </p>
          ) : (
            <div className="flex flex-col gap-1">
              {field.options.map((option) => (
                <label
                  key={option}
                  className="paragraph-sm flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-border px-3 py-2 text-foreground has-[:checked]:border-primary has-[:checked]:bg-primary/10"
                >
                  <input
                    type={isMultiple ? 'checkbox' : 'radio'}
                    name={field.key}
                    value={option}
                    checked={chosen.includes(option)}
                    onChange={() => {
                      if (!isMultiple) {
                        onChange(option)
                        return
                      }
                      onChange(
                        chosen.includes(option)
                          ? chosen.filter((item) => item !== option)
                          : [...chosen, option],
                      )
                    }}
                    aria-invalid={error ? true : undefined}
                    className="size-4 shrink-0 accent-primary"
                  />
                  {option}
                </label>
              ))}
            </div>
          )}
          {error && (
            <p
              id={errorId}
              role="alert"
              className="paragraph-sm text-destructive"
            >
              {error}
            </p>
          )}
        </fieldset>
      )
    }

    case 'dropdown': {
      const legendId = `${inputId}-label`
      return (
        <fieldset className="flex flex-col gap-1.5">
          <legend
            id={legendId}
            className="paragraph-sm font-medium text-muted-foreground"
          >
            <FieldLabel field={field} />
          </legend>
          {field.helpText && (
            <p id={helpId} className="paragraph-sm text-muted-foreground">
              {field.helpText}
            </p>
          )}
          <McSelect
            items={field.options.map((option) => ({
              value: option,
              label: option,
            }))}
            value={textValue(value)}
            onValueChange={(next) => onChange(next ?? '')}
          >
            <McSelectTrigger
              id={inputId}
              aria-labelledby={legendId}
              aria-describedby={describedBy}
              aria-invalid={error ? true : undefined}
              className="min-h-11 w-full"
            >
              <McSelectValue placeholder="Choose an option" />
            </McSelectTrigger>
            <McSelectContent className="w-full max-w-[calc(100vw-2rem)]">
              {field.options.map((option) => (
                <McSelectItem key={option} value={option}>
                  {option}
                </McSelectItem>
              ))}
            </McSelectContent>
          </McSelect>
          {error && (
            <p
              id={errorId}
              role="alert"
              className="paragraph-sm text-destructive"
            >
              {error}
            </p>
          )}
        </fieldset>
      )
    }

    case 'team':
      return (
        <TeamPicker
          field={field}
          value={textValue(value)}
          error={error}
          onChange={onChange}
        />
      )

    case 'number': {
      const { min, max, integer } = field.settings ?? {}
      return (
        <McInput
          id={inputId}
          name={field.key}
          type="number"
          label={<FieldLabel field={field} />}
          description={field.helpText ?? undefined}
          error={error}
          required={field.required}
          inputMode={integer ? 'numeric' : 'decimal'}
          step={integer ? 1 : 'any'}
          min={typeof min === 'number' ? min : undefined}
          max={typeof max === 'number' ? max : undefined}
          autoComplete="off"
          value={textValue(value)}
          onChange={(event) => onChange(event.target.value)}
        />
      )
    }

    case 'date': {
      const { min, max } = field.settings ?? {}
      return (
        <McInput
          id={inputId}
          name={field.key}
          type="date"
          label={<FieldLabel field={field} />}
          description={field.helpText ?? undefined}
          error={error}
          required={field.required}
          min={typeof min === 'string' ? min : undefined}
          max={typeof max === 'string' ? max : undefined}
          value={textValue(value)}
          onChange={(event) => onChange(event.target.value)}
        />
      )
    }

    case 'url':
      return (
        <McInput
          id={inputId}
          name={field.key}
          type="url"
          label={<FieldLabel field={field} />}
          description={field.helpText ?? undefined}
          error={error}
          required={field.required}
          inputMode="url"
          autoComplete="url"
          placeholder="https://"
          maxLength={URL_MAX}
          value={textValue(value)}
          onChange={(event) => onChange(event.target.value)}
        />
      )

    // A tick box. Its label is the question; a required one must be ticked.
    case 'yes_no':
      return (
        <div className="flex flex-col gap-1.5">
          <label className="paragraph-sm flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-border px-3 py-2 text-foreground has-[:checked]:border-primary has-[:checked]:bg-primary/10">
            <input
              id={inputId}
              type="checkbox"
              name={field.key}
              checked={textValue(value) === 'true'}
              onChange={(event) =>
                onChange(event.target.checked ? 'true' : 'false')
              }
              aria-invalid={error ? true : undefined}
              aria-describedby={describedBy}
              className="size-4 shrink-0 accent-primary"
            />
            <span>
              <FieldLabel field={field} />
            </span>
          </label>
          {field.helpText && (
            <p id={helpId} className="paragraph-sm text-muted-foreground">
              {field.helpText}
            </p>
          )}
          {error && (
            <p
              id={errorId}
              role="alert"
              className="paragraph-sm text-destructive"
            >
              {error}
            </p>
          )}
        </div>
      )

    case 'file':
      return (
        <fieldset
          id={inputId}
          tabIndex={-1}
          className="flex flex-col gap-1.5 outline-none"
        >
          <legend className="paragraph-sm font-medium text-muted-foreground">
            <FieldLabel field={field} />
          </legend>
          <p className="paragraph-sm break-words text-muted-foreground">
            File upload is not available yet. Contact the organizers if you need
            to send a file.
          </p>
        </fieldset>
      )

    default:
      return (
        <McInput
          id={inputId}
          name={field.key}
          type={
            field.type === 'email'
              ? 'email'
              : field.type === 'phone'
                ? 'tel'
                : 'text'
          }
          label={<FieldLabel field={field} />}
          description={field.helpText ?? undefined}
          error={error}
          required={field.required}
          inputMode={inputModeFor(field)}
          autoComplete={autoCompleteFor(field)}
          maxLength={maxLengthFor(field.type)}
          value={textValue(value)}
          onChange={(event) => onChange(event.target.value)}
        />
      )
  }
}

const NEW_TEAM = '__new_team__'

// Join one of the event's teams, or name a new one. The answer is the team name either way.
function TeamPicker({
  field,
  value,
  error,
  onChange,
}: {
  field: PublicFormField
  value: string
  error?: string
  onChange: (value: PublicFormAnswer) => void
}) {
  const inputId = `field-${field.key}`
  const legendId = `${inputId}-label`
  const helpId = `${inputId}-help`
  const errorId = `${inputId}-error`
  const hintId = `${inputId}-hint`
  const teams = field.options
  // With no team yet there is nothing to join: start with the name box.
  const [creating, setCreating] = useState(
    teams.length === 0 || (value !== '' && !teams.includes(value)),
  )
  const describedBy = error ? errorId : field.helpText ? helpId : undefined

  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend
        id={legendId}
        className="paragraph-sm font-medium text-muted-foreground"
      >
        <FieldLabel field={field} />
      </legend>
      {field.helpText && (
        <p id={helpId} className="paragraph-sm text-muted-foreground">
          {field.helpText}
        </p>
      )}
      {teams.length > 0 && (
        <McSelect
          items={[
            ...teams.map((team) => ({ value: team, label: team })),
            { value: NEW_TEAM, label: 'Create a new team' },
          ]}
          value={creating ? NEW_TEAM : value}
          onValueChange={(next) => {
            const isNew = next === NEW_TEAM
            setCreating(isNew)
            onChange(isNew || !next ? '' : next)
          }}
        >
          <McSelectTrigger
            id={creating ? undefined : inputId}
            aria-labelledby={legendId}
            aria-describedby={creating ? undefined : describedBy}
            aria-invalid={error && !creating ? true : undefined}
            className="min-h-11 w-full"
          >
            <McSelectValue placeholder="Choose your team" />
          </McSelectTrigger>
          <McSelectContent className="w-full max-w-[calc(100vw-2rem)]">
            {teams.map((team) => (
              <McSelectItem key={team} value={team}>
                {team}
              </McSelectItem>
            ))}
            <McSelectItem value={NEW_TEAM}>Create a new team</McSelectItem>
          </McSelectContent>
        </McSelect>
      )}
      {creating && (
        <McInput
          id={inputId}
          name={field.key}
          label="New team name"
          aria-describedby={describedBy ? `${describedBy} ${hintId}` : hintId}
          aria-invalid={error ? true : undefined}
          required={field.required}
          maxLength={TEAM_NAME_MAX}
          autoComplete="off"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      {/* The list only shows teams HR approved, so a team a teammate just named is joined by typing it (#153). */}
      {creating && (
        <p id={hintId} className="paragraph-sm text-muted-foreground">
          Teammate already signed up? Type the team name they gave to join them.
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="paragraph-sm text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  )
}
