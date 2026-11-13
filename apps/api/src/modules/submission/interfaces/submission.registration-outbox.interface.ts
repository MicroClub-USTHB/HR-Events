import type { InferSelectModel } from 'drizzle-orm';
import type { submissionRegistrationOutboxTable } from '@modules/submission/tables/submission.registration-outbox.table';

export type IRegistrationOutbox = InferSelectModel<
    typeof submissionRegistrationOutboxTable
>;

export interface IRegistrationOutboxCreate {
    formId: string;
    payload: Record<string, unknown>;
    idempotencyKey: string;
}
