import { createFileRoute } from '@tanstack/react-router'
import { EmailComposer } from '@/features/email-sending'
import { useAuthMe } from '@/features/email-sending/api/email-queries'
import { useCan } from '@/shared/hooks/use-can'
import { AccessProvider } from '@/shared/components/common/AccessProvider'

export const Route = createFileRoute('/staff/emails')({
  component: StaffEmailsRoute,
})

function StaffEmailsRoute() {
  const meQuery = useAuthMe()
  const permissions = meQuery.data?.permissions ?? []

  return (
    <AccessProvider
      permissions={permissions}
      isLoading={meQuery.isLoading}
      error={meQuery.error ? (meQuery.error as Error) : null}
    >
      <StaffEmailsContent
        isLoading={meQuery.isLoading}
        isError={meQuery.isError}
        error={meQuery.error}
      />
    </AccessProvider>
  )
}

function StaffEmailsContent({
  isLoading,
  isError,
  error,
}: {
  isLoading: boolean
  isError: boolean
  error: unknown
}) {
  const canSend = useCan('events.email.send')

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

      {isLoading ? (
        <div className="demo-panel animate-pulse" role="status" aria-label="Loading permissions">
          <div className="mb-2 h-4 w-48 rounded bg-[var(--line)]" />
          <div className="h-3 w-64 rounded bg-[var(--line)]" />
          <span className="sr-only">Checking permissions…</span>
        </div>
      ) : isError ? (
        <div className="demo-alert demo-alert-danger" role="alert">
          <p className="m-0 text-sm font-semibold">Failed to verify permissions</p>
          <p className="m-0 mt-1 text-sm text-[var(--sea-ink-soft)]">
            {(error as any)?.message ?? 'Could not reach authentication service. Please log in again.'}
          </p>
        </div>
      ) : (
        <EmailComposer canSend={canSend} />
      )}
    </main>
  )
}
