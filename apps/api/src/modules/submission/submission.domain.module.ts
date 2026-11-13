import { Module } from '@nestjs/common';
import { McidModule } from '@common/mcid/mcid.module';
import { SecretModule } from '@common/secret/secret.module';
import { FormDomainModule } from '@modules/form/form.domain.module';
import { SubmissionDomain } from '@modules/submission/domains/submission.domain';
import { SubmissionRepositoryModule } from '@modules/submission/submission.repository.module';
import { SubmissionUtil } from '@modules/submission/utils/submission.util';
import { SubmissionValidatorUtil } from '@modules/submission/utils/submission.validator.util';

@Module({
    controllers: [],
    providers: [SubmissionDomain, SubmissionUtil, SubmissionValidatorUtil],
    exports: [SubmissionDomain, SubmissionUtil, SubmissionValidatorUtil],
    imports: [
        SubmissionRepositoryModule,
        FormDomainModule,
        SecretModule,
        McidModule,
    ],
})
export class SubmissionDomainModule {}
