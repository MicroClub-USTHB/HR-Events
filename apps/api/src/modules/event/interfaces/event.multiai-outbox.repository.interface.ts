import type { IEventMultiaiOutbox } from '@modules/event/interfaces/event.multiai-outbox.interface';

export interface IEventMultiaiOutboxRepository {
    enqueue(eventId: string): Promise<void>;
    enqueueMissing(): Promise<number>;
    claimDue(
        limit: number,
        lockSeconds: number,
    ): Promise<IEventMultiaiOutbox[]>;
    markSent(id: string): Promise<void>;
    markFailed(
        id: string,
        error: string,
        nextAttemptAt: Date | null,
    ): Promise<void>;
}
