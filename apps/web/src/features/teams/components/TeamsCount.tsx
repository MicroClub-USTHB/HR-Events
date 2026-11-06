import { McBadge } from '@/shared/components/ui/mc-badge'
import { useTeams } from '../api/queries'

// The number of active teams, shown after the Teams tab's name. Nothing while it loads or if it failed:
// the tab itself shows those states.
export function TeamsCount({ eventId }: { eventId: string }) {
  const teams = useTeams(eventId)
  if (teams.data === undefined) {
    return null
  }
  return <McBadge variant="secondary">{teams.data.length}</McBadge>
}
