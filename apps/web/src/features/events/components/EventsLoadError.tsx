import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { toEventError } from '../api/mappers'

interface EventsLoadErrorProps {
  title: string
  error: unknown
  onRetry: () => void
}

// A route's load failure, shown inside the dashboard's content pane (the shell keeps its own <main> and heading).
export function EventsLoadError({
  title,
  error,
  onRetry,
}: EventsLoadErrorProps) {
  return (
    <div className="flex flex-col items-start gap-3">
      <McAlert
        variant="destructive"
        title={title}
        description={toEventError(error).message}
      />
      <McButton variant="secondary" onClick={onRetry} className="min-h-11">
        Retry
      </McButton>
    </div>
  )
}
