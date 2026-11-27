import { RotateCw, TriangleAlert } from 'lucide-react'
import { BrandPanel } from '@/shared/components/common/BrandPanel'
import { McButton } from '@/shared/components/ui/mc-button'
import { McCard } from '@/shared/components/ui/mc-card'
import { ApiError } from '@/shared/types'

interface DashboardErrorProps {
  error: unknown
  onRetry: () => void
}

// A failure that is not 401 or 403 says nothing about the session, so it offers a retry instead of the login page.
// During an MCID outage only check-in must keep working (spec); whether /auth/me still answers then is the API's call.
function diagnose(error: unknown): string {
  if (error instanceof ApiError && error.status === 0) {
    return 'The server cannot be reached. Check your connection, then retry.'
  }
  if (error instanceof ApiError && error.status === 503) {
    return 'Micro Club sign-in is unavailable right now. Retry in a moment.'
  }
  return 'Something went wrong while opening the dashboard.'
}

export function DashboardError({ error, onRetry }: DashboardErrorProps) {
  const message = diagnose(error)

  return (
    <main className="flex min-h-svh items-center justify-center bg-background p-4">
      <McCard className="max-w-3xl animate-rise gap-6 p-6 md:flex-row md:items-stretch">
        <div className="order-last md:order-none md:w-5/12">
          <BrandPanel caption="We'll be right back." />
        </div>
        <div className="flex flex-1 flex-col justify-center gap-4">
          <div className="flex flex-col gap-1">
            <p className="flex items-center gap-1.5 paragraph-xs font-medium text-foreground">
              <TriangleAlert
                className="size-3.5 text-warning"
                aria-hidden="true"
              />
              Something went wrong
            </p>
            <h1 className="header-xs sm:header-sm text-card-foreground">
              The dashboard could not be opened
            </h1>
            <p
              role="alert"
              className="paragraph-sm sm:paragraph-md text-muted-foreground"
            >
              {message}
            </p>
          </div>
          <McButton
            icon="leading"
            iconDefinition={<RotateCw aria-hidden="true" />}
            onClick={onRetry}
            className="min-h-11 self-start"
          >
            Retry
          </McButton>
        </div>
      </McCard>
    </main>
  )
}
