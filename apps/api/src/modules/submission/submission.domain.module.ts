import { Module } from '@nestjs/common';
import { SubmissionDomain } from '@modules/submission/domains/submission.domain';
import { SubmissionRepositoryModule } from '@modules/submission/submission.repository.module';
import { SubmissionUtil } from '@modules/submission/utils/submission.util';

@Module({
    controllers: [],
    providers: [SubmissionDomain, SubmissionUtil],
    exports: [SubmissionDomain, SubmissionUtil],
    imports: [SubmissionRepositoryModule],
})
export class SubmissionDomainModule {}
