import type { EventPermission } from '@hr-event/contracts'

// UI shape of the signed-in staff member. The wire shape (IAuthMeResponse) lives in @hr-event/contracts.
export interface CurrentUser {
  discordId: string
  displayName: string
  permissions: EventPermission[]
}
