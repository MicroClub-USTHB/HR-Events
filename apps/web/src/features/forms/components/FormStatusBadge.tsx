import { StatePill } from '@/shared/components/common/StatePill'
import { STATUS_LABELS } from '../lib/labels'
import type { FormStatus } from '../types'

interface FormStatusBadgeProps {
  status: FormStatus
}

export function FormStatusBadge({ status }: FormStatusBadgeProps) {
  return (
    <StatePill tone={status === 'open' ? 'success' : 'neutral'}>
      {STATUS_LABELS[status]}
    </StatePill>
  )
}
