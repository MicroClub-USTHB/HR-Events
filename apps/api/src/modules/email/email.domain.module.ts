import { Module } from '@nestjs/common';
import { EmailDomain } from '@modules/email/domains/email.domain';
import { EmailRepositoryModule } from '@modules/email/email.repository.module';
import { EmailUtil } from '@modules/email/utils/email.util';

@Module({
    controllers: [],
    providers: [EmailDomain, EmailUtil],
    exports: [EmailDomain, EmailUtil],
    imports: [EmailRepositoryModule],
})
export class EmailDomainModule {}
