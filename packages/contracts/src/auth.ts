// The six event permissions HR Events recognises. The names are defined in MCID.
export const EVENT_PERMISSIONS = [
  "events.create",
  "events.responses.read",
  "events.email.send",
  "events.review",
  "events.checkin",
  "events.templates.manage",
] as const;

export type EventPermission = (typeof EVENT_PERMISSIONS)[number];

/**
 * Response payload for GET /v1/staff/auth/me.
 * `permissions` is everything MCID returned; the web keeps only the EVENT_PERMISSIONS.
 * @public
 */
export interface IAuthMeResponse {
  discordId: string;
  displayName: string;
  permissions: string[];
}
