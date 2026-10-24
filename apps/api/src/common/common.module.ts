import { Module } from '@nestjs/common';
import { DatabaseModule } from '@common/database/database.module';
import { McidModule } from '@common/mcid/mcid.module';
import { PaginationModule } from '@common/pagination/pagination.module';

@Module({
    imports: [DatabaseModule, PaginationModule, McidModule],
    exports: [McidModule],
})
export class CommonModule {}
