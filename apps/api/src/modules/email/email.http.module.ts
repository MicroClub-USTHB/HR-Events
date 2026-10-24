import { Module } from '@nestjs/common';
import { EmailDomainModule } from '@modules/email/email.domain.module';
import { EmailHttpService } from '@modules/email/services/email.http.service';

@Module({
    controllers: [],
    providers: [EmailHttpService],
    exports: [EmailHttpService],
    imports: [EmailDomainModule],
})
export class EmailHttpModule {}
