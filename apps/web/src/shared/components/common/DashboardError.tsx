import { RotateCw, TriangleAlert } from 'lucide-react'
import { ScanlineBackdrop } from '@/shared/components/common/ScanlineBackdrop'
import { TerminalPanel } from '@/shared/components/common/TerminalPanel'
import type { TerminalLine } from '@/shared/components/common/TerminalPanel'
import { McButton } from '@/shared/components/ui/mc-button'
import { McCard } from '@/shared/components/ui/mc-card'
import { ApiError } from '@/shared/types'

interface DashboardErrorProps {
  error: unknown
  onRetry: () => void
}

interface Fault {
  message: string
  line: TerminalLine
}

// A failure that is not 401 or 403 says nothing about the session, so it offers a retry instead of the login page.
// During an MCID outage only check-in must keep working (spec); whether /auth/me still answers then is the API's call.
function diagnose(error: unknown): Fault {
  if (error instanceof ApiError && error.status === 0) {
    return {
      message:
        'The server cannot be reached. Check your connection, then retry.',
      line: { label: 'network', value: 'offline', tone: 'destructive' },
    }
  }
  if (error instanceof ApiError && error.status === 503) {
    return {
      message:
        'Micro Club sign-in (MCID) is unavailable right now. Retry in a moment.',
      line: { label: 'mcid', value: 'unreachable', tone: 'destructive' },
    }
  }
  return {
    message: 'Something went wrong while opening the dashboard.',
    line: { label: 'dashboard', value: 'error', tone: 'destructive' },
  }
}

export function DashboardError({ error, onRetry }: DashboardErrorProps) {
  const fault = diagnose(error)

  return (
    <main className="relative isolate flex min-h-svh items-center justify-center overflow-hidden bg-background p-4">
      <ScanlineBackdrop tone="warning" />
      <McCard className="max-w-3xl animate-rise gap-6 p-6 md:flex-row md:items-stretch">
        <div className="order-last md:order-none md:w-5/12">
          <TerminalPanel
            title="hr_event — fault"
            lines={[
              fault.line,
              { label: 'retry', value: 'ready', tone: 'warning' },
            ]}
            prompt="press_retry"
          />
        </div>
        <div className="flex flex-1 flex-col justify-center gap-4">
          <div className="flex flex-col gap-1">
            <p className="flex items-center gap-1.5 font-mono paragraph-xs uppercase tracking-widest text-warning">
              <TriangleAlert className="size-3.5" aria-hidden="true" />
              {'// system fault'}
            </p>
            <h1 className="header-xs sm:header-sm text-card-foreground">
              The dashboard could not be opened
            </h1>
            <p
              role="alert"
              className="paragraph-sm sm:paragraph-md text-muted-foreground"
            >
              {fault.message}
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
