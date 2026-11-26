import { Injectable } from '@nestjs/common';

interface IPermissionCacheEntry {
    permissions: string[];
    expiresAt: number;
}

@Injectable()
export class AuthUtil {
    private readonly permissionCache = new Map<string, IPermissionCacheEntry>();

    parseCookies(cookieHeader?: string): Record<string, string> {
        if (!cookieHeader) {
            return {};
        }

        const cookies: Record<string, string> = {};
        for (const item of cookieHeader.split(';')) {
            const trimmed = item.trim();
            if (!trimmed) {
                continue;
            }
            const eqIdx = trimmed.indexOf('=');
            if (eqIdx === -1) {
                continue;
            }
            const key = trimmed.slice(0, eqIdx).trim();
            const val = trimmed.slice(eqIdx + 1).trim();
            try {
                cookies[key] = decodeURIComponent(val);
            } catch {
                cookies[key] = val;
            }
        }
        return cookies;
    }

    getCachedPermissions(discordId: string): string[] | null {
        const entry = this.permissionCache.get(discordId);
        if (!entry) {
            return null;
        }
        if (Date.now() > entry.expiresAt) {
            this.permissionCache.delete(discordId);
            return null;
        }
        return entry.permissions;
    }

    setCachedPermissions(
        discordId: string,
        permissions: string[],
        ttlMs: number,
    ): void {
        this.permissionCache.set(discordId, {
            permissions,
            expiresAt: Date.now() + ttlMs,
        });
    }

    clearPermissionCache(discordId?: string): void {
        if (discordId) {
            this.permissionCache.delete(discordId);
        } else {
            this.permissionCache.clear();
        }
    }
}
