import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { IAuthConfig } from '@configs/auth.config';
import { DashboardEventPermissions } from '@modules/auth/constants/auth.constant';
import { AuthInvalidStateException } from '@modules/auth/exceptions/auth.invalid-state.exception';
import { AuthNoDashboardAccessException } from '@modules/auth/exceptions/auth.no-dashboard-access.exception';
import { AuthSessionExpiredException } from '@modules/auth/exceptions/auth.session-expired.exception';
import type { IAuthSessionPayload } from '@modules/auth/interfaces/auth.interface';

@Injectable()
export class AuthDomain {
    private readonly config: IAuthConfig;

    constructor(private readonly configService: ConfigService) {
        this.config = this.configService.getOrThrow<IAuthConfig>('auth');
    }

    private hmac(data: string): Buffer {
        return createHmac('sha256', this.config.sessionSecret)
            .update(data)
            .digest();
    }

    private constantTimeEqual(a: string, b: string): boolean {
        if (!/^[0-9a-f]{64}$/.test(a) || !/^[0-9a-f]{64}$/.test(b)) {
            return false;
        }
        const bufA = Buffer.from(a, 'hex');
        const bufB = Buffer.from(b, 'hex');
        if (bufA.length !== bufB.length) {
            return false;
        }
        return timingSafeEqual(bufA, bufB);
    }

    validateDashboardAccess(permissions: string[]): boolean {
        const hasAccess = DashboardEventPermissions.some(p =>
            permissions.includes(p),
        );
        if (!hasAccess) {
            throw new AuthNoDashboardAccessException();
        }
        return true;
    }

    verifyOAuthCookieMatch(cookieState?: string, expectedState?: string): void {
        if (!cookieState || !expectedState || cookieState !== expectedState) {
            throw new AuthInvalidStateException(
                'OAuth state cookie missing or mismatch',
            );
        }
    }

    createOAuthState(): string {
        const nonce = randomBytes(16).toString('hex');
        const timestamp = Math.floor(Date.now() / 1000);
        const signature = this.hmac(`${nonce}:${timestamp}`).toString('hex');
        return `${nonce}.${timestamp}.${signature}`;
    }

    verifyOAuthState(state: string, maxAgeSeconds = 600): void {
        const parts = state.split('.');
        if (parts.length !== 3) {
            throw new AuthInvalidStateException('Malformed OAuth state');
        }

        const [nonce, timestampStr, signature] = parts;
        const timestamp = Number.parseInt(timestampStr, 10);
        if (Number.isNaN(timestamp)) {
            throw new AuthInvalidStateException(
                'Invalid OAuth state timestamp',
            );
        }

        const now = Math.floor(Date.now() / 1000);
        if (now - timestamp > maxAgeSeconds || timestamp > now + 60) {
            throw new AuthInvalidStateException('OAuth state expired');
        }

        const expectedSig = this.hmac(`${nonce}:${timestamp}`).toString('hex');
        if (!this.constantTimeEqual(signature, expectedSig)) {
            throw new AuthInvalidStateException(
                'OAuth state signature mismatch',
            );
        }
    }

    createSessionToken(payload: IAuthSessionPayload): string {
        const json = JSON.stringify(payload);
        const encoded = Buffer.from(json, 'utf8').toString('base64url');
        const signature = this.hmac(encoded).toString('hex');
        return `${encoded}.${signature}`;
    }

    verifySessionToken(token: string): IAuthSessionPayload {
        const parts = token.split('.');
        if (parts.length !== 2) {
            throw new AuthSessionExpiredException('Malformed session token');
        }

        const [encoded, signature] = parts;
        const expectedSig = this.hmac(encoded).toString('hex');
        if (!this.constantTimeEqual(signature, expectedSig)) {
            throw new AuthSessionExpiredException('Session signature mismatch');
        }

        let payload: IAuthSessionPayload;
        try {
            const raw = Buffer.from(encoded, 'base64url').toString('utf8');
            payload = JSON.parse(raw) as IAuthSessionPayload;
        } catch {
            throw new AuthSessionExpiredException('Session payload corrupted');
        }

        if (
            typeof payload.discordId !== 'string' ||
            typeof payload.expiresAt !== 'number'
        ) {
            throw new AuthSessionExpiredException('Invalid session fields');
        }

        const now = Math.floor(Date.now() / 1000);
        if (payload.expiresAt <= now) {
            throw new AuthSessionExpiredException('Session expired');
        }

        return payload;
    }
}
