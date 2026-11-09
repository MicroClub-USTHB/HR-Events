import { McBadge, McBadgeDot } from '@/shared/components/ui/mc-badge'

interface EventStatusBadgeProps {
  archived: boolean
}

// Active events carry a primary dot, like a live tag; the word is always there, so colour is not the only signal.
export function EventStatusBadge({ archived }: EventStatusBadgeProps) {
  return archived ? (
    <McBadge variant="outline" className="text-muted-foreground">
      Archived
    </McBadge>
  ) : (
    <McBadge variant="outline" icon={<McBadgeDot className="text-primary" />}>
      Active
    </McBadge>
  )
}
