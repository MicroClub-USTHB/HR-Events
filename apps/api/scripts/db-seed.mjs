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
    writeSync(2, '\n[seed] DATABASE_URL is not set\n\n');
    process.exit(1);
}

const pool = new Pool({ connectionString: url });
try {
    const seedModule = pathToFileURL(
        resolve(appRoot, 'dist/migration/person-types.util.js'),
    ).href;
    const { seedPersonTypes } = await import(seedModule);
    await seedPersonTypes(drizzle(pool));
    writeSync(1, '[seed] person types ensured\n');

    const templatesModule = pathToFileURL(
        resolve(appRoot, 'dist/migration/email-templates.util.js'),
    ).href;
    const { seedEmailTemplates } = await import(templatesModule);
    await seedEmailTemplates(drizzle(pool));
    writeSync(1, '[seed] email templates ensured\n');

    const workflowsModule = pathToFileURL(
        resolve(appRoot, 'dist/migration/workflows.util.js'),
    ).href;
    const { seedWorkflows } = await import(workflowsModule);
    await seedWorkflows(drizzle(pool));
    writeSync(1, '[seed] default workflows ensured\n');
} finally {
    await pool.end();
}
