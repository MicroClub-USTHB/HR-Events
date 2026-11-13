import { Module } from '@nestjs/common';
import { WorkerModule } from '@common/worker/worker.module';
import { SubmissionDomainModule } from '@modules/submission/submission.domain.module';
import { SubmissionHttpService } from '@modules/submission/services/submission.http.service';
import { SubmissionOutboxWorkerService } from '@modules/submission/services/submission.outbox-worker.service';

@Module({
    controllers: [],
    providers: [SubmissionHttpService, SubmissionOutboxWorkerService],
    exports: [SubmissionHttpService, SubmissionOutboxWorkerService],
    imports: [SubmissionDomainModule, WorkerModule],
})
export class SubmissionHttpModule {}
