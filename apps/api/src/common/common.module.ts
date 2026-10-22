import { Module } from '@nestjs/common';
import { DatabaseModule } from '@common/database/database.module';
import { PaginationModule } from '@common/pagination/pagination.module';

@Module({
    imports: [DatabaseModule, PaginationModule],
})
export class CommonModule {}
