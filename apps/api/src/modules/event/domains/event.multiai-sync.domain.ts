import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { MultiaiHttpService } from '@common/multiai/services/multiai.http.service';
import type { IMultiaiConfig } from '@configs/multiai.config';
import {
    EventMultiaiBackoffBaseMs,
    EventMultiaiBackoffMaxMs,
    EventMultiaiBatchSize,
    EventMultiaiLockSeconds,
    EventMultiaiMaxAttempts,
} from '@modules/event/constants/event.multiai-sync.constant';
import type { IEventMultiaiOutbox } from '@modules/event/interfaces/event.multiai-outbox.interface';
import { EventMultiaiOutboxRepository } from '@modules/event/repositories/event.multiai-outbox.repository';
import { EventRepository } from '@modules/event/repositories/event.repository';

@Injectable()
export class EventMultiaiSyncDomain {
    private readonly logger = new Logger(EventMultiaiSyncDomain.name);

    constructor(
        private readonly eventMultiaiOutboxRepository: EventMultiaiOutboxRepository,
        private readonly eventRepository: EventRepository,
        private readonly multiaiHttpService: MultiaiHttpService,
        private readonly configService: ConfigService,
    ) {}

    private async fail(row: IEventMultiaiOutbox, error: string): Promise<void> {
        const retry = row.attempts < EventMultiaiMaxAttempts;
        const delayMs = Math.min(
            EventMultiaiBackoffBaseMs * 2 ** (row.attempts - 1),
            EventMultiaiBackoffMaxMs,
        );
        await this.eventMultiaiOutboxRepository.markFailed(
            row.id,
            error,
            retry ? new Date(Date.now() + delayMs) : null,
        );
    }

    private async processRow(row: IEventMultiaiOutbox): Promise<void> {
        const event = await this.eventRepository.findOneById(row.eventId);
        if (!event) {
            await this.eventMultiaiOutboxRepository.markFailed(
                row.id,
                'Event not found',
                null,
            );
            return;
        }

        const result = await this.multiaiHttpService.pushEvent({
            external_id: event.id,
            name: event.name,
            starts_at: event.startsAt.toISOString(),
            ends_at: event.endsAt.toISOString(),
        });

        if (result.ok) {
            await this.eventMultiaiOutboxRepository.markSent(row.id);
            return;
        }

        await this.fail(row, result.error ?? 'Unknown error');
    }

    /** One worker tick: send every due outbox row. No-op while sync is disabled. */
    async processPending(): Promise<void> {
        const { enabled } =
            this.configService.getOrThrow<IMultiaiConfig>('multiai');
        if (!enabled) {
            return;
        }

        const rows = await this.eventMultiaiOutboxRepository.claimDue(
            EventMultiaiBatchSize,
            EventMultiaiLockSeconds,
        );
        for (const row of rows) {
            try {
                await this.processRow(row);
            } catch (error) {
                this.logger.error(
                    `Unexpected error syncing outbox row ${row.id}: ${AppBaseException.describeForLog(error)}`,
                );
                await this.fail(
                    row,
                    error instanceof Error ? error.message : String(error),
                );
            }
        }
    }
}
