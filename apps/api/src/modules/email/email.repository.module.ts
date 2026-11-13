import { Module } from '@nestjs/common';
import { EmailTemplateRepository } from '@modules/email/repositories/email.template.repository';
import { EmailSendRepository } from '@modules/email/repositories/email.send.repository';

@Module({
    controllers: [],
    providers: [EmailTemplateRepository, EmailSendRepository],
    exports: [EmailTemplateRepository, EmailSendRepository],
    imports: [],
})
export class EmailRepositoryModule {}
