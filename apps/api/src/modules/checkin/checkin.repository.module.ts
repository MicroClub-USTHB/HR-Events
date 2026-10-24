import { Module } from '@nestjs/common';
import { CheckinRepository } from '@modules/checkin/repositories/checkin.repository';

@Module({
    controllers: [],
    providers: [CheckinRepository],
    exports: [CheckinRepository],
    imports: [],
})
export class CheckinRepositoryModule {}
