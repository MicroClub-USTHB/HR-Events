import { createFileRoute } from '@tanstack/react-router'
import { EmailComposer } from '@/features/email-sending'

export const Route = createFileRoute('/staff/emails')({
  component: StaffEmailsPage,
})

function StaffEmailsPage() {
  // In future iterations with real auth/permissions, this will read from a usePermissions() or useCan() hook.
  // Default to true for development until auth lands.
  const canSend = true

  return (
    <main className="page-wrap px-4 py-8 sm:py-12">
      <div className="mb-8">
        <p className="island-kicker mb-2">Staff Operations</p>
        <h1 className="display-title text-3xl font-bold tracking-tight text-[var(--sea-ink)] sm:text-4xl">
          Email Dispatch
        </h1>
        <p className="mt-2 max-w-2xl text-base text-[var(--sea-ink-soft)]">
          Review, preview, and dispatch event status notification emails to applicants and attendees.
        </p>
      </div>

      <EmailComposer canSend={canSend} />
    </main>
  )
}
