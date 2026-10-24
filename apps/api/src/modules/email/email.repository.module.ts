import { Module } from '@nestjs/common';
import { EmailRepository } from '@modules/email/repositories/email.repository';

@Module({
    controllers: [],
    providers: [EmailRepository],
    exports: [EmailRepository],
    imports: [],
})
export class EmailRepositoryModule {}
