import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import type { EmailSendStatus, EmailTemplateKind } from '@hr-event/contracts';
import type { emailSendTable } from '@modules/email/tables/email.send.table';

export type IEmailSend = Omit<
    InferSelectModel<typeof emailSendTable>,
    'kind' | 'status'
> & {
    kind: EmailTemplateKind;
    status: EmailSendStatus;
};

export type IEmailSendInsertData = Omit<
    InferInsertModel<typeof emailSendTable>,
    'kind' | 'status'
> & {
    kind: EmailTemplateKind;
    status?: EmailSendStatus;
};

export type IEmailSendUpdateData = Partial<
    Pick<
        IEmailSend,
        | 'status'
        | 'attempts'
        | 'nextAttemptAt'
        | 'lockedUntil'
        | 'lastError'
        | 'sentAt'
    >
>;

/** A candidate recipient, resolved from the event person and its type and team. */
export interface IEmailRecipient {
    eventPersonId: string;
    personId: string;
    email: string;
    name: string;
    typeId: string;
    typeName: string;
    teamId: string | null;
    teamName: string | null;
}

export interface IEmailPreviewResult {
    eligibleCount: number;
    sampleSubject: string;
    sampleHtml: string;
}

export interface IEmailQueueResult {
    queued: number;
    alreadySent: number;
    skippedStaff: number;
}

export interface IEmailResendResult {
    resent: number;
    skipped: number;
}
