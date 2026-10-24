import type { EmailPreviewResult } from '../types'

interface Props {
  preview: EmailPreviewResult | undefined
  isLoading: boolean
  isError: boolean
  errorMessage: string | undefined
}

export default function EmailPreviewCard({
  preview,
  isLoading,
  isError,
  errorMessage,
}: Props) {
  if (isLoading) {
    return (
      <div className="demo-panel animate-pulse" role="status" aria-label="Loading preview">
        <div className="mb-3 h-4 w-1/3 rounded bg-[var(--line)]" />
        <div className="mb-2 h-3 w-full rounded bg-[var(--line)]" />
        <div className="mb-2 h-3 w-2/3 rounded bg-[var(--line)]" />
        <div className="h-24 rounded-lg bg-[var(--line)]" />
        <span className="sr-only">Loading email preview…</span>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="demo-alert demo-alert-danger" role="alert">
        <p className="m-0 text-sm font-semibold">Preview failed</p>
        <p className="m-0 mt-1 text-sm text-[var(--sea-ink-soft)]">
          {errorMessage ?? 'An unexpected error occurred while loading the preview.'}
        </p>
      </div>
    )
  }

  if (!preview) return null

  if (preview.eligibleCount === 0) {
    return (
      <div className="demo-panel" role="status">
        <p className="m-0 text-center text-sm text-[var(--sea-ink-soft)]">
          Nobody is waiting for this email
        </p>
      </div>
    )
  }

  return (
    <div className="demo-panel">
      <div className="mb-3 flex items-center justify-between">
        <p className="island-kicker m-0">Email preview</p>
        <span className="demo-pill">
          {preview.eligibleCount} recipient{preview.eligibleCount !== 1 ? 's' : ''}
        </span>
      </div>
      {preview.sampleSubject && (
        <p className="m-0 mb-2 text-sm font-semibold text-[var(--sea-ink)]">
          Subject: {preview.sampleSubject}
        </p>
      )}
      <div
        className="demo-code-block max-h-72 overflow-y-auto text-sm"
        // Rendered HTML preview from the server. This is a server-generated
        // template preview, not user input, so dangerouslySetInnerHTML is
        // acceptable here.
        dangerouslySetInnerHTML={{ __html: preview.sampleHtml }}
        aria-label="Email body preview"
      />
    </div>
  )
}
