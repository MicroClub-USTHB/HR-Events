import { McBadge, McBadgeDot } from '@/shared/components/ui/mc-badge'
import { STATUS_LABELS } from '../lib/labels'
import type { FormStatus } from '../types'

interface FormStatusBadgeProps {
  status: FormStatus
}

// An open form carries a primary dot, like a live tag; the word is always there, so colour is not the only signal.
export function FormStatusBadge({ status }: FormStatusBadgeProps) {
  if (status === 'open') {
    return (
      <McBadge variant="outline" icon={<McBadgeDot className="text-primary" />}>
        {STATUS_LABELS.open}
      </McBadge>
    )
  }
  return (
    <McBadge variant="outline" className="text-muted-foreground">
      {STATUS_LABELS[status]}
    </McBadge>
  )
}
