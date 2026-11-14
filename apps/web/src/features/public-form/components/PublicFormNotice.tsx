import {
  CalendarX,
  CircleX,
  Clock3,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react'
import { McCard } from '@/shared/components/ui/mc-card'
import { McButton } from '@/shared/components/ui/mc-button'
import type { PublicFormFailureKind } from '../types'

interface PublicFormNoticeProps {
  kind: PublicFormFailureKind
  message: string
  /** The page offers a retry for a failure that may pass, never for a closed or unknown form. */
  onRetry?: () => void
  isRetrying?: boolean
}

const NOTICES: Record<
  PublicFormFailureKind,
  { title: string; icon: LucideIcon; canRetry: boolean }
> = {
  'not-found': {
    title: 'This link is not a form',
    icon: CircleX,
    canRetry: false,
  },
  closed: {
    title: 'This form is closed',
    icon: CalendarX,
    canRetry: false,
  },
  'rate-limited': {
    title: 'Too many attempts',
    icon: Clock3,
    canRetry: true,
  },
  error: {
    title: 'The form could not be loaded',
    icon: TriangleAlert,
    canRetry: true,
  },
}

export function PublicFormNotice({
  kind,
  message,
  onRetry,
  isRetrying = false,
}: PublicFormNoticeProps) {
  const notice = NOTICES[kind]
  const Icon = notice.icon
  const showsRetry = notice.canRetry && onRetry !== undefined

  return (
    <McCard className="items-start gap-4 p-6">
      <div
        aria-hidden="true"
        className="flex size-11 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground"
      >
        <Icon className="size-5" />
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <h1 className="header-sm break-words text-foreground">
          {notice.title}
        </h1>
        <p
          role={
            kind === 'error' || kind === 'rate-limited' ? 'alert' : undefined
          }
          className="paragraph-sm break-words text-muted-foreground"
        >
          {message}
        </p>
      </div>
      {showsRetry && (
        <McButton
          variant="secondary"
          isLoading={isRetrying}
          onClick={onRetry}
          className="min-h-11"
        >
          Try again
        </McButton>
      )}
    </McCard>
  )
}
