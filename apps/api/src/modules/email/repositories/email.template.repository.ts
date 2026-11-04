import { Injectable } from '@nestjs/common';
import { and, asc, eq, isNull, or } from 'drizzle-orm';
import type { EmailTemplateKind } from '@hr-event/contracts';
import { DatabaseService } from '@common/database/services/database.service';
import type {
    IEmailTemplate,
    IEmailTemplateCreateData,
} from '@modules/email/interfaces/email.template.interface';
import type { IEmailTemplateRepository } from '@modules/email/interfaces/email.template.repository.interface';
import { emailTemplateTable } from '@modules/email/tables/email.template.table';

@Injectable()
export class EmailTemplateRepository implements IEmailTemplateRepository {
    constructor(private readonly databaseService: DatabaseService) {}

    /** The shared defaults, plus the overrides of `eventId` when given. */
    async findByScope(eventId: string | null): Promise<IEmailTemplate[]> {
        const rows = await this.databaseService.client
            .select()
            .from(emailTemplateTable)
            .where(
                eventId
                    ? or(
                          isNull(emailTemplateTable.eventId),
                          eq(emailTemplateTable.eventId, eventId),
                      )
                    : isNull(emailTemplateTable.eventId),
            )
            .orderBy(
                asc(emailTemplateTable.kind),
                asc(emailTemplateTable.createdAt),
            );

        return rows as IEmailTemplate[];
    }

    /** Every template that could apply to this event, person type and kind. */
    async findCandidates(
        eventId: string,
        personTypeId: string | null,
        kind: EmailTemplateKind,
    ): Promise<IEmailTemplate[]> {
        const rows = await this.databaseService.client
            .select()
            .from(emailTemplateTable)
            .where(
                and(
                    eq(emailTemplateTable.kind, kind),
                    or(
                        isNull(emailTemplateTable.eventId),
                        eq(emailTemplateTable.eventId, eventId),
                    ),
                    personTypeId
                        ? or(
                              isNull(emailTemplateTable.personTypeId),
                              eq(emailTemplateTable.personTypeId, personTypeId),
                          )
                        : isNull(emailTemplateTable.personTypeId),
                ),
            );

        return rows as IEmailTemplate[];
    }

    async findOneById(id: string): Promise<IEmailTemplate | null> {
        const rows = await this.databaseService.client
            .select()
            .from(emailTemplateTable)
            .where(eq(emailTemplateTable.id, id))
            .limit(1);

        return (rows[0] as IEmailTemplate | undefined) ?? null;
    }

    async create(data: IEmailTemplateCreateData): Promise<IEmailTemplate> {
        const rows = await this.databaseService.client
            .insert(emailTemplateTable)
            .values(data)
            .returning();

        return rows[0] as IEmailTemplate;
    }

    async updateById(
        id: string,
        data: { subject: string; body: string; updatedBy: string },
    ): Promise<IEmailTemplate | null> {
        const rows = await this.databaseService.client
            .update(emailTemplateTable)
            .set({ ...data, updatedAt: new Date() })
            .where(eq(emailTemplateTable.id, id))
            .returning();

        return (rows[0] as IEmailTemplate | undefined) ?? null;
    }

    async deleteById(id: string): Promise<IEmailTemplate | null> {
        const rows = await this.databaseService.client
            .delete(emailTemplateTable)
            .where(eq(emailTemplateTable.id, id))
            .returning();

        return (rows[0] as IEmailTemplate | undefined) ?? null;
    }
}
