import { EVENT_PERMISSIONS } from '@hr-event/contracts'
import type { EventPermission, MeDto } from '@hr-event/contracts'
import type { CurrentUser } from '../types'

const isEventPermission = (name: string): name is EventPermission =>
  (EVENT_PERMISSIONS as readonly string[]).includes(name)

// Keeps only the six event permissions: the API is trusted for access, but its data is still checked at the boundary.
export function toCurrentUser(dto: MeDto): CurrentUser {
  return {
    discordId: dto.discordId,
    displayName: dto.displayName,
    permissions: dto.permissions.filter(isEventPermission),
  }
}
