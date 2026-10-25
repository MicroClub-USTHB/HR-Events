/**
 * The 6 club-level event permissions recognized by HR Events.
 *
 * @public
 */
export const DashboardEventPermissions = [
    'events.create',
    'events.responses.read',
    'events.email.send',
    'events.review',
    'events.checkin',
    'events.templates.manage',
] as const;

/**
 * Union of the 6 club-level event permissions recognized by HR Events.
 *
 * @public
 */
export type DashboardEventPermission =
    (typeof DashboardEventPermissions)[number];

/**
 * Cookie name used for the session token.
 *
 * @public
 */
export const AuthSessionCookieName = 'hr_session';

/**
 * Cookie name used for OAuth state CSRF mitigation.
 *
 * @public
 */
export const AuthOauthStateCookieName = 'hr_oauth_state';

/**
 * Reflector metadata key for single required permission.
 *
 * @public
 */
export const AuthRequirePermissionMetaKey = 'auth:require-permission';

/**
 * Reflector metadata key for any-of required permissions.
 *
 * @public
 */
export const AuthRequireAnyPermissionMetaKey = 'auth:require-any-permission';
