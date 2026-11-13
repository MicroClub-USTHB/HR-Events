import { Module } from '@nestjs/common';
import { McidModule } from '@common/mcid/mcid.module';
import { SecretModule } from '@common/secret/secret.module';
import { FormDomainModule } from '@modules/form/form.domain.module';
import { PersonDomainModule } from '@modules/person/person.domain.module';
import { SubmissionDomain } from '@modules/submission/domains/submission.domain';
import { SubmissionRepositoryModule } from '@modules/submission/submission.repository.module';
import { SubmissionCsvUtil } from '@modules/submission/utils/submission.csv.util';
import { SubmissionUtil } from '@modules/submission/utils/submission.util';
import { SubmissionValidatorUtil } from '@modules/submission/utils/submission.validator.util';
import { TeamDomainModule } from '@modules/team/team.domain.module';
import { WorkflowDomainModule } from '@modules/workflow/workflow.domain.module';

@Module({
    controllers: [],
    providers: [
        SubmissionDomain,
        SubmissionUtil,
        SubmissionValidatorUtil,
        SubmissionCsvUtil,
    ],
    exports: [
        SubmissionDomain,
        SubmissionUtil,
        SubmissionValidatorUtil,
        SubmissionCsvUtil,
    ],
    imports: [
        SubmissionRepositoryModule,
        FormDomainModule,
        PersonDomainModule,
        WorkflowDomainModule,
        TeamDomainModule,
        SecretModule,
        McidModule,
    ],
})
export class SubmissionDomainModule {}
