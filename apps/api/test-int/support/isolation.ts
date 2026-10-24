import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type { DatabaseService } from '@common/database/services/database.service';
import { readDatabaseUrl } from '@testint/support/database-url';

export type ITestDatabaseService = Pick<
    DatabaseService,
    'client' | 'withTransaction'
>;

export async function withIsolatedDatabase<T>(
    callback: (database: ITestDatabaseService) => Promise<T>,
): Promise<T> {
    const pool = new Pool({
        connectionString: readDatabaseUrl(),
        connectionTimeoutMillis: 5000,
    });
    try {
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            const database = drizzle(client);
            return await callback({
                client: database,
                withTransaction: txCallback =>
                    txCallback(
                        database as unknown as IDatabaseTransactionClient,
                    ),
            });
        } finally {
            try {
                await client.query('ROLLBACK');
                client.release();
            } catch {
                client.release(true);
            }
        }
    } finally {
        await pool.end();
    }
}
