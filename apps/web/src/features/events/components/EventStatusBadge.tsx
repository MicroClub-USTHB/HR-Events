import { StatePill } from '@/shared/components/common/StatePill'

interface EventStatusBadgeProps {
  archived: boolean
}

export function EventStatusBadge({ archived }: EventStatusBadgeProps) {
  return archived ? (
    <StatePill tone="neutral">Archived</StatePill>
  ) : (
    <StatePill tone="primary">Active</StatePill>
  )
}
