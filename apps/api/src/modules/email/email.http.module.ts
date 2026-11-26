import { Module } from '@nestjs/common';
import { EmailDomainModule } from '@modules/email/email.domain.module';
import { EmailTemplateHttpService } from '@modules/email/services/email.template.http.service';
import { EmailSendHttpService } from '@modules/email/services/email.send.http.service';

@Module({
    controllers: [],
    providers: [EmailTemplateHttpService, EmailSendHttpService],
    exports: [EmailTemplateHttpService, EmailSendHttpService],
    imports: [EmailDomainModule],
})
export class EmailHttpModule {}
