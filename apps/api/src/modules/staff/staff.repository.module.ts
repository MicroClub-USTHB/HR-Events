import { Module } from '@nestjs/common';
import { StaffRepository } from '@modules/staff/repositories/staff.repository';

@Module({
    controllers: [],
    providers: [StaffRepository],
    exports: [StaffRepository],
    imports: [],
})
export class StaffRepositoryModule {}
