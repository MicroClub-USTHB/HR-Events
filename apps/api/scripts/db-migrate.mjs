import { existsSync, writeSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';

// Applies the committed SQL migrations (apps/api/drizzle) with the runtime
// dependencies only (no drizzle-kit). Safe to run on every deploy: applied
// migrations are skipped. Used by the production image (API start-up and the `migrate` one-shot).
const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '..');
const envFile = resolve(appRoot, '.env');

if (existsSync(envFile)) {
    process.loadEnvFile(envFile);
}

const url = process.env.DATABASE_URL;
if (!url) {
    writeSync(2, '\n[migrate] DATABASE_URL is not set\n\n');
    process.exit(1);
}

const pool = new Pool({ connectionString: url });
try {
    await migrate(drizzle(pool), {
        migrationsFolder: resolve(appRoot, 'drizzle'),
    });
    writeSync(1, '[migrate] migrations applied\n');
} finally {
    await pool.end();
}
