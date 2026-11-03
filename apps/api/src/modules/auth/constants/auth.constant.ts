import { EVENT_PERMISSIONS, type EventPermission } from '@hr-event/contracts';

/**
 * The 6 club-level event permissions recognized by HR Events.
 * Defined once in `@hr-event/contracts`, so the API and the web app share one list.
 *
 * @public
 */
export const DashboardEventPermissions = EVENT_PERMISSIONS;

/**
 * Union of the 6 club-level event permissions recognized by HR Events.
 *
 * @public
 */
export type DashboardEventPermission = EventPermission;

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
