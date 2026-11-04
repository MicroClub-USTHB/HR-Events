import { Module } from '@nestjs/common';
import { EmailTemplateDomain } from '@modules/email/domains/email.template.domain';
import { EmailRepositoryModule } from '@modules/email/email.repository.module';
import { EventDomainModule } from '@modules/event/event.domain.module';
import { PersonDomainModule } from '@modules/person/person.domain.module';
import { EmailTemplateUtil } from '@modules/email/utils/email.template.util';

@Module({
    controllers: [],
    providers: [EmailTemplateDomain, EmailTemplateUtil],
    exports: [EmailTemplateDomain, EmailTemplateUtil],
    imports: [EmailRepositoryModule, EventDomainModule, PersonDomainModule],
})
export class EmailDomainModule {}
