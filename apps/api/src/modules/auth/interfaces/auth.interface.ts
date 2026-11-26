/**
 * Decoded payload stored within the signed session cookie.
 * @public
 */
export interface IAuthSessionPayload {
    discordId: string;
    expiresAt: number;
    cachedCheckinGrant: boolean;
}

/**
 * Member profile and permissions returned by /v1/staff/auth/me.
 * @public
 */
export interface IAuthMemberProfile {
    discordId: string;
    displayName: string;
    permissions: string[];
}
