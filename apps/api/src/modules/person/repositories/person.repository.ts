import { Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type {
    IPerson,
    IPersonInsertData,
    IPersonUpdateData,
} from '@modules/person/interfaces/person.interface';
import type { IPersonRepository } from '@modules/person/interfaces/person.repository.interface';
import { personTable } from '@modules/person/tables/person.table';

@Injectable()
export class PersonRepository implements IPersonRepository {
    constructor(private readonly databaseService: DatabaseService) {}

    async findOneById(id: string): Promise<IPerson | null> {
        const rows = await this.databaseService.client
            .select()
            .from(personTable)
            .where(eq(personTable.id, id))
            .limit(1);

        return rows[0] ?? null;
    }

    async findOneByEmail(email: string): Promise<IPerson | null> {
        const rows = await this.databaseService.client
            .select()
            .from(personTable)
            .where(eq(personTable.email, email))
            .limit(1);

        return rows[0] ?? null;
    }

    async findOneByDiscordId(discordId: string): Promise<IPerson | null> {
        const rows = await this.databaseService.client
            .select()
            .from(personTable)
            .where(eq(personTable.discordId, discordId))
            .limit(1);

        return rows[0] ?? null;
    }

    async create(data: IPersonInsertData): Promise<IPerson> {
        const rows = await this.databaseService.client
            .insert(personTable)
            .values(data)
            .returning();

        return rows[0];
    }

    async createInTx(
        tx: IDatabaseTransactionClient,
        data: IPersonInsertData,
    ): Promise<IPerson> {
        const rows = await tx.insert(personTable).values(data).returning();

        return rows[0];
    }

    async updateById(
        id: string,
        data: IPersonUpdateData,
    ): Promise<IPerson | null> {
        const rows = await this.databaseService.client
            .update(personTable)
            .set({ ...data, updatedAt: new Date() })
            .where(eq(personTable.id, id))
            .returning();

        return rows[0] ?? null;
    }
}
