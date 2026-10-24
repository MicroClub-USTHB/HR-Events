// Wire shape of the signed-in staff member (GET /v1/staff/auth/me). The permission names are defined in MCID.
export const EVENT_PERMISSIONS = [
  'events.create',
  'events.responses.read',
  'events.email.send',
  'events.review',
  'events.checkin',
  'events.templates.manage',
] as const

export type EventPermission = (typeof EVENT_PERMISSIONS)[number]

export interface MeDto {
  discordId: string
  displayName: string
  permissions: EventPermission[]
}
