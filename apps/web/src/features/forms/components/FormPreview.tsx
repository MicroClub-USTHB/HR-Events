import { ChevronDown, Circle, Plus, Square, Users } from 'lucide-react'
import { useId } from 'react'
import type { EventFormDetail, FormField } from '../types'

interface FormPreviewProps {
  form: EventFormDetail
}

// A live, read-only picture of the public form (issue #19 renders the real one): the same order, labels,
// required marks, help text and options. Nothing in it can be filled in, so it is hidden from the tab order.
export function FormPreview({ form }: FormPreviewProps) {
  const headingId = useId()
  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5"
    >
      <h2
        id={headingId}
        className="font-display text-base font-semibold text-foreground"
      >
        Preview
      </h2>
      <div className="flex flex-col gap-4 rounded-md border border-dashed border-border bg-background p-4">
        <div className="flex flex-col gap-1">
          <p className="header-xs text-foreground">{form.name}</p>
          {form.description && (
            // Plain text, never HTML: line breaks are kept by CSS.
            <p className="paragraph-sm break-words whitespace-pre-line text-muted-foreground">
              {form.description}
            </p>
          )}
        </div>
        {form.fields.length === 0 ? (
          <p className="paragraph-sm text-muted-foreground">
            The form has no fields yet.
          </p>
        ) : (
          <ol className="flex flex-col gap-4">
            {form.fields.map((field) => (
              <li key={field.id} className="flex flex-col gap-1.5">
                <PreviewField field={field} />
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  )
}

const PLACEHOLDERS: Partial<Record<FormField['type'], string>> = {
  short_text: 'Short answer',
  long_text: 'Long answer',
  email: 'name@example.com',
  phone: '+213 …',
  dropdown: 'Pick one',
  number: '0',
  date: 'dd / mm / yyyy',
  url: 'https://',
}

function PreviewField({ field }: { field: FormField }) {
  return (
    <>
      <p className="paragraph-sm font-medium text-foreground">
        {field.label}
        {field.required && <span className="text-destructive"> *</span>}
        {field.required && <span className="sr-only"> (required)</span>}
      </p>
      {field.helpText && (
        <p className="paragraph-sm break-words whitespace-pre-line text-muted-foreground">
          {field.helpText}
        </p>
      )}
      {field.type === 'single_choice' || field.type === 'multiple_choice' ? (
        <ul className="flex flex-col gap-1">
          {field.options.map((option) => (
            <li
              key={option}
              className="paragraph-sm flex items-center gap-2 text-foreground"
            >
              {field.type === 'single_choice' ? (
                <Circle
                  aria-hidden="true"
                  className="size-4 text-muted-foreground"
                />
              ) : (
                <Square
                  aria-hidden="true"
                  className="size-4 text-muted-foreground"
                />
              )}
              {option}
            </li>
          ))}
        </ul>
      ) : field.type === 'team' ? (
        <TeamPreview />
      ) : field.type === 'yes_no' ? (
        <div
          aria-hidden="true"
          className="paragraph-sm flex min-h-11 items-center gap-2 text-foreground"
        >
          <Square className="size-4 text-muted-foreground" />
          Yes
        </div>
      ) : (
        <div
          aria-hidden="true"
          className={
            field.type === 'long_text'
              ? 'paragraph-sm min-h-20 rounded-md border border-border px-3 py-2 text-muted-foreground'
              : 'paragraph-sm flex min-h-11 items-center justify-between rounded-md border border-border px-3 text-muted-foreground'
          }
        >
          {PLACEHOLDERS[field.type]}
          {field.type === 'dropdown' && <ChevronDown className="size-4" />}
        </div>
      )}
      {field.type === 'dropdown' && (
        <p className="sr-only">Options: {field.options.join(', ')}</p>
      )}
    </>
  )
}

// What the public team field looks like: pick one of the event's teams, or name a new one.
// Typos in a new name are matched to an existing team on submit, so people land in the right team.
function TeamPreview() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-2">
      <div className="paragraph-sm flex min-h-11 items-center gap-2 rounded-lg border border-border bg-input px-3.5 text-muted-foreground shadow-sm">
        <Users className="size-4 shrink-0" />
        <span className="flex-1">Choose your team</span>
        <ChevronDown className="size-4" />
      </div>
      <div className="paragraph-sm flex items-center gap-2 rounded-lg border border-dashed border-border bg-card px-3.5 py-2.5 text-muted-foreground">
        <Plus className="size-4 shrink-0 text-primary" />
        <span className="text-foreground">Create a new team</span>
        <span className="ml-auto hidden sm:inline">
          Type a name; similar names join the same team
        </span>
      </div>
    </div>
  )
}
