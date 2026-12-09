import type { OnModuleInit } from '@nestjs/common';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { WorkerService } from '@common/worker/services/worker.service';
import type { IWorkerConfig } from '@configs/worker.config';
import { SubmissionDomain } from '@modules/submission/domains/submission.domain';

@Injectable()
export class SubmissionOutboxWorkerService implements OnModuleInit {
    private readonly logger = new Logger(SubmissionOutboxWorkerService.name);

    constructor(
        private readonly workerService: WorkerService,
        private readonly configService: ConfigService,
        private readonly submissionDomain: SubmissionDomain,
    ) {}

    // Registered before any bootstrap hook: WorkerService schedules only the jobs it knows when it bootstraps.
    onModuleInit(): void {
        const config = this.configService.getOrThrow<IWorkerConfig>('worker');
        const intervalSeconds = config.queueIntervalSeconds;

        this.workerService.registerIntervalJob(
            'submission-outbox',
            intervalSeconds,
            async () => {
                try {
                    await this.submissionDomain.processPendingOutbox();
                } catch (error) {
                    this.logger.error(
                        `Error during submission outbox processing: ${AppBaseException.describeForLog(error)}`,
                    );
                }
            },
        );
    }
}
