import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '..', '..');
const composeDefault =
    'postgres://postgres:postgres@localhost:5432/hr_events_test';

export function readDatabaseUrl(): string {
    const fromEnvironment = process.env.DATABASE_URL_TEST;
    if (fromEnvironment) return fromEnvironment;
    const envFile = resolve(appRoot, '.env');
    if (existsSync(envFile)) {
        try {
            process.loadEnvFile(envFile);
        } catch {
            // a malformed .env falls through to the compose default
        }
    }
    return process.env.DATABASE_URL_TEST ?? composeDefault;
}

export function databaseNameOf(url: string): string | null {
    try {
        return decodeURIComponent(new URL(url).pathname.replace(/^\//, ''));
    } catch {
        return null;
    }
}

export function databaseHostOf(url: string): string | null {
    try {
        return new URL(url).hostname;
    } catch {
        return null;
    }
}
