import type { EmailTemplateKind } from '@hr-event/contracts';
import type {
    IEmailTemplate,
    IEmailTemplateCreateData,
} from '@modules/email/interfaces/email.template.interface';

export interface IEmailTemplateRepository {
    findByScope(eventId: string | null): Promise<IEmailTemplate[]>;
    findCandidates(
        eventId: string,
        personTypeId: string | null,
        kind: EmailTemplateKind,
    ): Promise<IEmailTemplate[]>;
    findOneById(id: string): Promise<IEmailTemplate | null>;
    create(data: IEmailTemplateCreateData): Promise<IEmailTemplate>;
    updateById(
        id: string,
        data: { subject: string; body: string; updatedBy: string },
    ): Promise<IEmailTemplate | null>;
    deleteById(id: string): Promise<IEmailTemplate | null>;
}
