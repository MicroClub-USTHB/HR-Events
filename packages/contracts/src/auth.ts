/**
 * Response payload for GET /v1/staff/auth/me.
 * @public
 */
export interface IAuthMeResponse {
    discordId: string;
    displayName: string;
    permissions: string[];
}
