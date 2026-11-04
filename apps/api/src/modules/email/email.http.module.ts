import { Module } from '@nestjs/common';
import { EmailDomainModule } from '@modules/email/email.domain.module';
import { EmailTemplateHttpService } from '@modules/email/services/email.template.http.service';

@Module({
    controllers: [],
    providers: [EmailTemplateHttpService],
    exports: [EmailTemplateHttpService],
    imports: [EmailDomainModule],
})
export class EmailHttpModule {}
