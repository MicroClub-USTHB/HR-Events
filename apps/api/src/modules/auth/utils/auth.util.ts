import { Injectable } from '@nestjs/common';

@Injectable()
export class AuthUtil {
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
}
