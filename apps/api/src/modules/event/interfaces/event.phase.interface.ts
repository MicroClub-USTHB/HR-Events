import type { InferSelectModel } from 'drizzle-orm';
import type { eventPhaseTable } from '@modules/event/tables/event.phase.table';

export type IEventPhase = InferSelectModel<typeof eventPhaseTable>;

export interface IEventPhaseReorderItem {
    id: string;
    position: number;
}
