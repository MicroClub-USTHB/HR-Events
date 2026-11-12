import { Module } from '@nestjs/common';
import { RegistrationOutboxRepository } from '@modules/submission/repositories/submission.registration-outbox.repository';
import { SubmissionRepository } from '@modules/submission/repositories/submission.repository';

@Module({
    controllers: [],
    providers: [SubmissionRepository, RegistrationOutboxRepository],
    exports: [SubmissionRepository, RegistrationOutboxRepository],
    imports: [],
})
export class SubmissionRepositoryModule {}
