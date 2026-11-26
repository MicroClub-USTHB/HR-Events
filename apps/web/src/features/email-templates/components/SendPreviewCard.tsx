import { countOf } from '../lib/deliveries'
import type { SendPreview } from '../types'
import { TemplatePreviewPanel } from './TemplatePreviewPanel'

interface SendPreviewCardProps {
  preview: SendPreview
}

// What HR checks before sending: who gets it, and the email one of them would read.
export function SendPreviewCard({ preview }: SendPreviewCardProps) {
  return (
    <section
      aria-label="Send preview"
      className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4"
    >
      <p className="paragraph-md text-foreground">
        <span className="header-xs">
          {countOf(preview.recipientCount, 'recipient', 'recipients')}
        </span>{' '}
        <span className="text-muted-foreground">
          will receive this email. People who already received it are not
          counted.
        </span>
      </p>
      <TemplatePreviewPanel preview={preview.sample} />
    </section>
  )
}
