import { Module } from '@nestjs/common';
import { McidModule } from '@common/mcid/mcid.module';
import { EventDomainModule } from '@modules/event/event.domain.module';
import { StaffDomain } from '@modules/staff/domains/staff.domain';
import { StaffRepositoryModule } from '@modules/staff/staff.repository.module';
import { StaffUtil } from '@modules/staff/utils/staff.util';

@Module({
    controllers: [],
    providers: [StaffDomain, StaffUtil],
    exports: [StaffDomain, StaffUtil],
    imports: [StaffRepositoryModule, EventDomainModule, McidModule],
})
export class StaffDomainModule {}
