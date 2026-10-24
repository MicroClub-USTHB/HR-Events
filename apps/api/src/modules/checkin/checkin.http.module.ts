import { Module } from '@nestjs/common';
import { CheckinDomainModule } from '@modules/checkin/checkin.domain.module';
import { CheckinHttpService } from '@modules/checkin/services/checkin.http.service';

@Module({
    controllers: [],
    providers: [CheckinHttpService],
    exports: [CheckinHttpService],
    imports: [CheckinDomainModule],
})
export class CheckinHttpModule {}
