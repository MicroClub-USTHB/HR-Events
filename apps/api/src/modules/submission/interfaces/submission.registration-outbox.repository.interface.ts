import type {
    IRegistrationOutbox,
    IRegistrationOutboxCreate,
} from '@modules/submission/interfaces/submission.registration-outbox.interface';

export interface IRegistrationOutboxRepository {
    create(data: IRegistrationOutboxCreate): Promise<IRegistrationOutbox>;
    claimPendingBatch(
        limit: number,
        lockSeconds: number,
    ): Promise<IRegistrationOutbox[]>;
    markSent(id: string): Promise<void>;
    markFailed(id: string, error: string, nextAttemptAt: Date): Promise<void>;
    countPendingByFormId(formId: string): Promise<number>;
    findLastErrorByFormId(formId: string): Promise<string | null>;
    findById(id: string): Promise<IRegistrationOutbox | null>;
}
