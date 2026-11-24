import type { InferSelectModel } from 'drizzle-orm';
import type { eventMultiaiOutboxTable } from '@modules/event/tables/event.multiai-outbox.table';

export type IEventMultiaiOutbox = InferSelectModel<
    typeof eventMultiaiOutboxTable
>;
