import { Module } from '@nestjs/common';
import { EventStaffController } from '@modules/event/controllers/event.staff.controller';
import { EventHttpModule } from '@modules/event/event.http.module';

@Module({
    controllers: [EventStaffController],
    imports: [EventHttpModule],
    providers: [],
    exports: [],
})
export class RouterHttpStaffModule {}
