import { Injectable } from '@nestjs/common';
import { and, asc, count, eq } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type {
    IFormField,
    IFormFieldInsert,
} from '@modules/form/interfaces/form.field.interface';
import type { IFormFieldRepository } from '@modules/form/interfaces/form.field.repository.interface';
import { formFieldTable } from '@modules/form/tables/form.field.table';

@Injectable()
export class FormFieldRepository implements IFormFieldRepository {
    constructor(private readonly databaseService: DatabaseService) {}

    async findAllByFormId(formId: string): Promise<IFormField[]> {
        return this.databaseService.client
            .select()
            .from(formFieldTable)
            .where(eq(formFieldTable.formId, formId))
            .orderBy(asc(formFieldTable.position));
    }

    async findOneById(id: string): Promise<IFormField | null> {
        const rows = await this.databaseService.client
            .select()
            .from(formFieldTable)
            .where(eq(formFieldTable.id, id))
            .limit(1);

        return rows[0] ?? null;
    }

    async findOneByFormIdAndKey(
        formId: string,
        key: string,
    ): Promise<IFormField | null> {
        const rows = await this.databaseService.client
            .select()
            .from(formFieldTable)
            .where(
                and(
                    eq(formFieldTable.formId, formId),
                    eq(formFieldTable.key, key),
                ),
            )
            .limit(1);

        return rows[0] ?? null;
    }

    async countByFormId(formId: string): Promise<number> {
        const rows = await this.databaseService.client
            .select({ total: count() })
            .from(formFieldTable)
            .where(eq(formFieldTable.formId, formId));

        return rows[0]?.total ?? 0;
    }

    async create(data: IFormFieldInsert): Promise<IFormField> {
        const rows = await this.databaseService.client
            .insert(formFieldTable)
            .values(data)
            .returning();

        return rows[0];
    }

    async createInTx(
        tx: IDatabaseTransactionClient,
        data: IFormFieldInsert,
    ): Promise<IFormField> {
        const rows = await tx.insert(formFieldTable).values(data).returning();
        return rows[0];
    }

    async updateById(
        id: string,
        data: Partial<IFormFieldInsert>,
    ): Promise<IFormField | null> {
        const rows = await this.databaseService.client
            .update(formFieldTable)
            .set({ ...data, updatedAt: new Date() })
            .where(eq(formFieldTable.id, id))
            .returning();

        return rows[0] ?? null;
    }

    async updateByIdInTx(
        tx: IDatabaseTransactionClient,
        id: string,
        data: Partial<IFormFieldInsert>,
    ): Promise<IFormField | null> {
        const rows = await tx
            .update(formFieldTable)
            .set({ ...data, updatedAt: new Date() })
            .where(eq(formFieldTable.id, id))
            .returning();

        return rows[0] ?? null;
    }

    async deleteById(id: string): Promise<boolean> {
        const rows = await this.databaseService.client
            .delete(formFieldTable)
            .where(eq(formFieldTable.id, id))
            .returning();

        return rows.length > 0;
    }

    async deleteByIdInTx(
        tx: IDatabaseTransactionClient,
        id: string,
    ): Promise<boolean> {
        const rows = await tx
            .delete(formFieldTable)
            .where(eq(formFieldTable.id, id))
            .returning();

        return rows.length > 0;
    }

    async reorderInTx(
        tx: IDatabaseTransactionClient,
        updates: { id: string; position: number }[],
    ): Promise<void> {
        // The (form_id, position) unique index is checked per row, so park
        // every field on a negative position before writing the final ones.
        for (const item of updates) {
            await tx
                .update(formFieldTable)
                .set({ position: -item.position })
                .where(eq(formFieldTable.id, item.id));
        }
        for (const item of updates) {
            await tx
                .update(formFieldTable)
                .set({ position: item.position, updatedAt: new Date() })
                .where(eq(formFieldTable.id, item.id));
        }
    }
}
