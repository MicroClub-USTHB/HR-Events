import { Global, Module } from '@nestjs/common';
import { DatabaseService } from '@common/database/services/database.service';
import { DatabaseUtil } from '@common/database/utils/database.util';

@Global()
@Module({
    providers: [DatabaseService, DatabaseUtil],
    exports: [DatabaseService, DatabaseUtil],
})
export class DatabaseModule {}
