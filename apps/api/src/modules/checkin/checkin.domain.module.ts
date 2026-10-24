import { Module } from '@nestjs/common';
import { CheckinDomain } from '@modules/checkin/domains/checkin.domain';
import { CheckinRepositoryModule } from '@modules/checkin/checkin.repository.module';
import { CheckinUtil } from '@modules/checkin/utils/checkin.util';

@Module({
    controllers: [],
    providers: [CheckinDomain, CheckinUtil],
    exports: [CheckinDomain, CheckinUtil],
    imports: [CheckinRepositoryModule],
})
export class CheckinDomainModule {}
