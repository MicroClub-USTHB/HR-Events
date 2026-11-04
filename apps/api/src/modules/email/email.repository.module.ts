import { Module } from '@nestjs/common';
import { EmailTemplateRepository } from '@modules/email/repositories/email.template.repository';

@Module({
    controllers: [],
    providers: [EmailTemplateRepository],
    exports: [EmailTemplateRepository],
    imports: [],
})
export class EmailRepositoryModule {}
