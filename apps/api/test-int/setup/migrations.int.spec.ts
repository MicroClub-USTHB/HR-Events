import { Pool } from 'pg';
import { readDatabaseUrl } from '@testint/support/database-url';

describe('integration setup', () => {
    it('applies the committed migrations to a clean schema', async () => {
        const pool = new Pool({ connectionString: readDatabaseUrl() });
        try {
            const result = await pool.query<{ events: string | null }>(
                "SELECT to_regclass('public.events') AS events",
            );
            expect(result.rows[0]?.events).toBe('events');
        } finally {
            await pool.end();
        }
    });
});
