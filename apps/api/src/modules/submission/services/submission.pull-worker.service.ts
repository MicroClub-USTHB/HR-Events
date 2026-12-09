import type { OnModuleInit } from '@nestjs/common';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { WorkerService } from '@common/worker/services/worker.service';
import type { IWorkerConfig } from '@configs/worker.config';
import { FormDomain } from '@modules/form/domains/form.domain';
import { SubmissionDomain } from '@modules/submission/domains/submission.domain';

@Injectable()
export class SubmissionPullWorkerService implements OnModuleInit {
    private readonly logger = new Logger(SubmissionPullWorkerService.name);

    constructor(
        private readonly workerService: WorkerService,
        private readonly configService: ConfigService,
        private readonly submissionDomain: SubmissionDomain,
        private readonly formDomain: FormDomain,
    ) {}

    // Registered before any bootstrap hook: WorkerService schedules only the jobs it knows when it bootstraps.
    onModuleInit(): void {
        const config = this.configService.getOrThrow<IWorkerConfig>('worker');
        const intervalSeconds = config.pullIntervalSeconds;

        this.workerService.registerIntervalJob(
            'submission-pull',
            intervalSeconds,
            async () => {
                try {
                    await this.processPendingPulls();
                } catch (error) {
                    this.logger.error(
                        `Error during scheduled submission pull: ${AppBaseException.describeForLog(error)}`,
                    );
                }
            },
        );
    }

    async processPendingPulls(): Promise<void> {
        const forms = await this.formDomain.findFormsWithLinkedWebhooks();
        for (const form of forms) {
            try {
                await this.submissionDomain.pullSubmissions(form.id, true);
            } catch (error) {
                this.logger.warn(
                    `Scheduled pull for form ${form.id} failed: ${AppBaseException.describeForLog(error)}`,
                );
            }
        }
    }
}
