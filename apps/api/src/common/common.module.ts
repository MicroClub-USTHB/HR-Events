import { Module } from '@nestjs/common';
import { DatabaseModule } from '@common/database/database.module';
import { EmailModule } from '@common/email/email.module';
import { McidModule } from '@common/mcid/mcid.module';
import { PaginationModule } from '@common/pagination/pagination.module';
import { SecretModule } from '@common/secret/secret.module';
import { WorkerModule } from '@common/worker/worker.module';

@Module({
    imports: [
        DatabaseModule,
        PaginationModule,
        McidModule,
        SecretModule,
        WorkerModule,
        EmailModule,
    ],
    exports: [McidModule],
})
export class CommonModule {}
