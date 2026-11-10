import type { TemplatePreview } from '../types'

interface TemplatePreviewPanelProps {
  preview: TemplatePreview
}

// The rendered email as plain text: the API's HTML is never injected, its lines are shown as text.
export function TemplatePreviewPanel({ preview }: TemplatePreviewPanelProps) {
  return (
    <section
      aria-label="Preview"
      className="flex flex-col gap-3 rounded-lg border border-border bg-muted p-4"
    >
      <p className="paragraph-sm text-muted-foreground">
        Preview for a sample person
      </p>
      <p className="paragraph-md font-medium text-foreground">
        <span className="sr-only">Subject: </span>
        {preview.subject}
      </p>
      {/* Text, not HTML: React escapes it, and the line breaks stay as written. */}
      <p className="paragraph-sm whitespace-pre-wrap break-words text-foreground">
        {preview.lines.join('\n')}
      </p>
    </section>
  )
}
