import { Module } from '@nestjs/common';
import { SubmissionRepository } from '@modules/submission/repositories/submission.repository';

@Module({
    controllers: [],
    providers: [SubmissionRepository],
    exports: [SubmissionRepository],
    imports: [],
})
export class SubmissionRepositoryModule {}
