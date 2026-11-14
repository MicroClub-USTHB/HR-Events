import { Module } from '@nestjs/common';
import { EmailModule } from '@common/email/email.module';
import { WorkerModule } from '@common/worker/worker.module';
import { EmailTemplateDomain } from '@modules/email/domains/email.template.domain';
import { EmailSendDomain } from '@modules/email/domains/email.send.domain';
import { EmailSendProcessor } from '@modules/email/processors/email.send.processor';
import { EmailRepositoryModule } from '@modules/email/email.repository.module';
import { CheckinDomainModule } from '@modules/checkin/checkin.domain.module';
import { EventDomainModule } from '@modules/event/event.domain.module';
import { PersonDomainModule } from '@modules/person/person.domain.module';
import { TeamDomainModule } from '@modules/team/team.domain.module';
import { WorkflowDomainModule } from '@modules/workflow/workflow.domain.module';
import { EmailTemplateUtil } from '@modules/email/utils/email.template.util';
import { EmailSendUtil } from '@modules/email/utils/email.send.util';

@Module({
    controllers: [],
    providers: [
        EmailTemplateDomain,
        EmailTemplateUtil,
        EmailSendDomain,
        EmailSendUtil,
        EmailSendProcessor,
    ],
    exports: [
        EmailTemplateDomain,
        EmailTemplateUtil,
        EmailSendDomain,
        EmailSendUtil,
    ],
    imports: [
        EmailRepositoryModule,
        EmailModule,
        WorkerModule,
        CheckinDomainModule,
        EventDomainModule,
        PersonDomainModule,
        TeamDomainModule,
        WorkflowDomainModule,
    ],
})
export class EmailDomainModule {}
