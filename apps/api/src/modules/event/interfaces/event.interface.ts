import type { InferSelectModel } from 'drizzle-orm';
import type { eventTable } from '@modules/event/tables/event.table';

export type IEvent = InferSelectModel<typeof eventTable>;
