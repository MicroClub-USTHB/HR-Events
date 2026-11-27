import { Copy } from 'lucide-react'
import { useState } from 'react'
import { McButton } from '@/shared/components/ui/mc-button'
import { toast } from '@/shared/components/ui/mc-sonner'
import { cn } from '@/shared/lib/utils'
import {
  curlExample,
  definitionUrl,
  pythonExample,
  submitUrl,
} from '../lib/endpoint'
import type { EventFormDetail } from '../types'

async function copyText(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(done)
  } catch {
    toast.error('It could not be copied.')
  }
}

const EXAMPLES = ['curl', 'python'] as const
type Example = (typeof EXAMPLES)[number]

// Every form is a small backend: it has its own URL that takes answers from anywhere (this site's public page,
// another site, a script). Shown from the moment the form exists; it starts accepting answers once the form is open.
export function FormEndpointPanel({ form }: { form: EventFormDetail }) {
  const [example, setExample] = useState<Example>('curl')
  const url = submitUrl(form.slug)
  const code = example === 'curl' ? curlExample(form) : pythonExample(form)

  return (
    <section
      aria-label="Form URL"
      className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5"
    >
      <div className="flex flex-col gap-1">
        <h2 className="header-xs text-foreground">Form URL</h2>
        <p className="paragraph-sm text-muted-foreground">
          Send answers to this URL from any site or script.{' '}
          {form.status === 'open'
            ? 'It is open and accepting answers.'
            : 'It accepts answers once the form is open.'}
        </p>
      </div>

      <UrlRow
        label="Submit answers (POST)"
        value={url}
        copyLabel="The submit URL is copied."
      />
      <UrlRow
        label="Read the fields (GET)"
        value={definitionUrl(form.slug)}
        copyLabel="The fields URL is copied."
      />

      <div className="flex flex-col gap-2">
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="sr-only">Example language</legend>
          {EXAMPLES.map((name) => (
            <McButton
              key={name}
              size="sm"
              variant={example === name ? 'primary' : 'secondary'}
              aria-pressed={example === name}
              onClick={() => setExample(name)}
              className="min-h-9"
            >
              {name === 'curl' ? 'curl' : 'Python'}
            </McButton>
          ))}
          <McButton
            size="sm"
            variant="tertiary"
            icon="leading"
            iconDefinition={<Copy aria-hidden="true" />}
            onClick={() => void copyText(code, 'The example is copied.')}
            className="ml-auto min-h-9"
          >
            Copy example
          </McButton>
        </fieldset>
        <pre className="paragraph-xs overflow-x-auto rounded-lg border border-border bg-muted p-3 font-mono text-foreground">
          <code>{code}</code>
        </pre>
      </div>
    </section>
  )
}

function UrlRow({
  label,
  value,
  copyLabel,
}: {
  label: string
  value: string
  copyLabel: string
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="paragraph-xs font-medium text-muted-foreground">
        {label}
      </span>
      <div className="flex items-center gap-2">
        <code
          className={cn(
            'paragraph-sm min-w-0 flex-1 overflow-x-auto rounded-lg border border-border bg-muted px-3 py-2 font-mono whitespace-nowrap text-foreground',
          )}
        >
          {value}
        </code>
        <McButton
          variant="secondary"
          icon="only"
          iconDefinition={<Copy aria-hidden="true" />}
          aria-label={`Copy: ${label}`}
          onClick={() => void copyText(value, copyLabel)}
          className="min-h-11 min-w-11"
        />
      </div>
    </div>
  )
}
