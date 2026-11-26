import { existsSync, writeSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '..');
const envFile = resolve(appRoot, '.env');

if (existsSync(envFile)) {
    process.loadEnvFile(envFile);
}

const url = process.env.DATABASE_URL;
if (!url) {
    writeSync(2, '\n[backfill] DATABASE_URL is not set\n\n');
    process.exit(1);
}

const pool = new Pool({ connectionString: url });
try {
    const backfillModule = pathToFileURL(
        resolve(appRoot, 'dist/migration/multiai-outbox.util.js'),
    ).href;
    const { backfillMultiaiOutbox } = await import(backfillModule);
    const added = await backfillMultiaiOutbox(drizzle(pool));
    writeSync(1, `[backfill] queued ${added} event(s) for MultiAi\n`);
} finally {
    await pool.end();
}
