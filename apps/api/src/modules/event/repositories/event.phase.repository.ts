import { Injectable } from '@nestjs/common';
import { asc, count, eq, max, sql } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import type {
    IEventPhase,
    IEventPhaseReorderItem,
} from '@modules/event/interfaces/event.phase.interface';
import type { IEventPhaseRepository } from '@modules/event/interfaces/event.phase.repository.interface';
import { eventPhaseTable } from '@modules/event/tables/event.phase.table';

@Injectable()
export class EventPhaseRepository implements IEventPhaseRepository {
    constructor(private readonly databaseService: DatabaseService) {}

    async findOrderedByStaff(): Promise<IEventPhase[]> {
        const rows = await this.databaseService.client
            .select()
            .from(eventPhaseTable)
            .orderBy(
                asc(eventPhaseTable.position),
                asc(eventPhaseTable.createdAt),
            );

        return rows;
    }

    async findOneById(id: string): Promise<IEventPhase | null> {
        const rows = await this.databaseService.client
            .select()
            .from(eventPhaseTable)
            .where(eq(eventPhaseTable.id, id))
            .limit(1);

        return rows[0] ?? null;
    }

    async create(name: string, maxCount: number): Promise<IEventPhase | null> {
        return this.databaseService.withTransaction(async tx => {
            await tx.execute(
                sql`LOCK TABLE ${eventPhaseTable} IN EXCLUSIVE MODE`,
            );

            const rows = await tx
                .select({
                    count: count(),
                    max: max(eventPhaseTable.position),
                })
                .from(eventPhaseTable);
            if ((rows[0]?.count ?? 0) >= maxCount) {
                return null;
            }

            const position = (rows[0]?.max ?? 0) + 1;
            const inserted = await tx
                .insert(eventPhaseTable)
                .values({ name, position })
                .returning();

            return inserted[0] as IEventPhase;
        });
    }

    async updateNameById(
        id: string,
        name: string,
    ): Promise<IEventPhase | null> {
        const rows = await this.databaseService.client
            .update(eventPhaseTable)
            .set({ name, updatedAt: new Date() })
            .where(eq(eventPhaseTable.id, id))
            .returning();

        return rows[0] ?? null;
    }

    async reorder(items: IEventPhaseReorderItem[]): Promise<void> {
        await this.databaseService.withTransaction(async tx => {
            await tx.execute(
                sql`LOCK TABLE ${eventPhaseTable} IN EXCLUSIVE MODE`,
            );

            for (const { id, position } of items) {
                await tx
                    .update(eventPhaseTable)
                    .set({ position, updatedAt: new Date() })
                    .where(eq(eventPhaseTable.id, id));
            }
        });
    }

    async deleteOneById(id: string): Promise<IEventPhase | null> {
        const rows = await this.databaseService.client
            .delete(eventPhaseTable)
            .where(eq(eventPhaseTable.id, id))
            .returning();

        return rows[0] ?? null;
    }
}
