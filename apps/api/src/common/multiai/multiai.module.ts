import { Module } from '@nestjs/common';
import { MultiaiHttpService } from '@common/multiai/services/multiai.http.service';

@Module({
    providers: [MultiaiHttpService],
    exports: [MultiaiHttpService],
})
export class MultiaiModule {}
