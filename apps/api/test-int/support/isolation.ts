import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type { DatabaseService } from '@common/database/services/database.service';
import { readDatabaseUrl } from '@testint/support/database-url';

export type ITestDatabaseService = Pick<
    DatabaseService,
    'client' | 'withTransaction'
>;

let pool: Pool | null = null;

function getPool(): Pool {
    if (!pool) {
        pool = new Pool({
            connectionString: readDatabaseUrl(),
            connectionTimeoutMillis: 5000,
        });
    }
    return pool;
}

export async function endIsolationPool(): Promise<void> {
    if (pool) {
        const current = pool;
        pool = null;
        await current.end();
    }
}

export async function withIsolatedDatabase<T>(
    callback: (database: ITestDatabaseService) => Promise<T>,
): Promise<T> {
    const client = await getPool().connect();
    try {
        await client.query('BEGIN');
        const database = drizzle(client);
        return await callback({
            client: database,
            withTransaction: async txCallback => {
                await client.query('SAVEPOINT test_tx');
                try {
                    return await txCallback(
                        database as unknown as IDatabaseTransactionClient,
                    );
                } catch (error) {
                    await client.query('ROLLBACK TO SAVEPOINT test_tx');
                    throw error;
                } finally {
                    await client.query('RELEASE SAVEPOINT test_tx');
                }
            },
        });
    } finally {
        try {
            await client.query('ROLLBACK');
            client.release();
        } catch {
            client.release(true);
        }
    }
}
