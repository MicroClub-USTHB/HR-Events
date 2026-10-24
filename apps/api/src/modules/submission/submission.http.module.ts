import { Module } from '@nestjs/common';
import { SubmissionDomainModule } from '@modules/submission/submission.domain.module';
import { SubmissionHttpService } from '@modules/submission/services/submission.http.service';

@Module({
    controllers: [],
    providers: [SubmissionHttpService],
    exports: [SubmissionHttpService],
    imports: [SubmissionDomainModule],
})
export class SubmissionHttpModule {}
