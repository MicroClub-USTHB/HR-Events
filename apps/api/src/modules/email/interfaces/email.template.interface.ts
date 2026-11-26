import type { InferSelectModel } from 'drizzle-orm';
import type { EmailTemplateKind } from '@hr-event/contracts';
import type { emailTemplateTable } from '@modules/email/tables/email.template.table';

export type IEmailTemplate = Omit<
    InferSelectModel<typeof emailTemplateTable>,
    'kind'
> & { kind: EmailTemplateKind };

export interface IEmailTemplateCreateData {
    eventId: string | null;
    personTypeId: string | null;
    kind: EmailTemplateKind;
    subject: string;
    body: string;
    updatedBy: string;
}

export interface IEmailTemplateVariables {
    name: string;
    eventName: string;
    eventDate: string;
    eventLocation: string;
    personType: string;
    teamName: string;
    qrCode: string;
}
