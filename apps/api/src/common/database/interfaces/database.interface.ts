import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

export type IDatabaseClient = NodePgDatabase;

export type IDatabaseTransactionClient = Parameters<
    Parameters<IDatabaseClient['transaction']>[0]
>[0];
