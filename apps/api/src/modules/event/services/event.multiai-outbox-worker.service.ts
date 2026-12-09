import type { OnModuleInit } from '@nestjs/common';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { WorkerService } from '@common/worker/services/worker.service';
import type { IWorkerConfig } from '@configs/worker.config';
import { EventMultiaiSyncDomain } from '@modules/event/domains/event.multiai-sync.domain';

@Injectable()
export class EventMultiaiOutboxWorkerService implements OnModuleInit {
    private readonly logger = new Logger(EventMultiaiOutboxWorkerService.name);

    constructor(
        private readonly workerService: WorkerService,
        private readonly configService: ConfigService,
        private readonly eventMultiaiSyncDomain: EventMultiaiSyncDomain,
    ) {}

    // Registered before any bootstrap hook: WorkerService schedules only the jobs it knows when it bootstraps.
    onModuleInit(): void {
        const config = this.configService.getOrThrow<IWorkerConfig>('worker');

        this.workerService.registerIntervalJob(
            'event-multiai-outbox',
            config.queueIntervalSeconds,
            async () => {
                try {
                    await this.eventMultiaiSyncDomain.processPending();
                } catch (error) {
                    this.logger.error(
                        `Error during MultiAi event sync processing: ${AppBaseException.describeForLog(error)}`,
                    );
                }
            },
        );
    }
}
