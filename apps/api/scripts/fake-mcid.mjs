// Starts the fake MCID (the server the specs use) for local development.
// Run: pnpm --filter @hr-event/api dev:mcid   (needs a built API: pnpm --filter @hr-event/api build)
// It listens on the port of MCID_BASE_URL (default http://localhost:3001) and accepts any non-empty X-API-Key.
import { existsSync } from 'node:fs';

if (existsSync('.env')) {
    process.loadEnvFile('.env');
}

const entry = new URL(
    '../dist/common/mcid/utils/mcid.fake-server.util.js',
    import.meta.url,
);
if (!existsSync(entry)) {
    console.error(
        '[fake-mcid] dist/ not found. Run: pnpm --filter @hr-event/api build',
    );
    process.exit(1);
}

const { FakeMcidServer } = await import(entry.href);
const baseUrl = process.env.MCID_BASE_URL ?? 'http://localhost:3001';
const port = Number(new URL(baseUrl).port) || 3001;

const server = new FakeMcidServer({ port });
const url = await server.start();
console.log(`[fake-mcid] listening on ${url} (set MCID_BASE_URL=${baseUrl})`);

for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => {
        void server.stop().then(() => process.exit(0));
    });
}
