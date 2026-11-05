import { Module } from '@nestjs/common';
import { StaffDomainModule } from '@modules/staff/staff.domain.module';
import { StaffHttpService } from '@modules/staff/services/staff.http.service';

@Module({
    controllers: [],
    providers: [StaffHttpService],
    exports: [StaffHttpService],
    imports: [StaffDomainModule],
})
export class StaffHttpModule {}
