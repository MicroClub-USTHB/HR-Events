import { env } from '@/shared/lib/env'

// The wording is configuration, never code: decision #9 (consent, retention) must be settled by the owner
// before the first public event, so the area stays empty until the deployment supplies it.
export function PrivacyNotice() {
  const notice = env.VITE_PUBLIC_FORM_PRIVACY_NOTICE
  if (notice === '') {
    return null
  }
  return (
    <aside
      aria-label="Privacy"
      className="rounded-lg border border-border bg-muted/50 p-4"
    >
      <p className="paragraph-xs break-words whitespace-pre-line text-muted-foreground">
        {notice}
      </p>
    </aside>
  )
}
