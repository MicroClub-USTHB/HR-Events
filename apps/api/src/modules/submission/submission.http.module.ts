import { Module } from '@nestjs/common';
import { WorkerModule } from '@common/worker/worker.module';
import { FormDomainModule } from '@modules/form/form.domain.module';
import { SubmissionDomainModule } from '@modules/submission/submission.domain.module';
import { SubmissionHttpService } from '@modules/submission/services/submission.http.service';
import { SubmissionOutboxWorkerService } from '@modules/submission/services/submission.outbox-worker.service';
import { SubmissionPullWorkerService } from '@modules/submission/services/submission.pull-worker.service';

@Module({
    controllers: [],
    providers: [
        SubmissionHttpService,
        SubmissionOutboxWorkerService,
        SubmissionPullWorkerService,
    ],
    exports: [
        SubmissionHttpService,
        SubmissionOutboxWorkerService,
        SubmissionPullWorkerService,
    ],
    imports: [SubmissionDomainModule, FormDomainModule, WorkerModule],
})
export class SubmissionHttpModule {}
