import { Module } from '@nestjs/common';
import { EventDomainModule } from '@modules/event/event.domain.module';
import { EventHttpService } from '@modules/event/services/event.http.service';
import { EventPhaseHttpService } from '@modules/event/services/event.phase.http.service';

@Module({
    controllers: [],
    providers: [EventHttpService, EventPhaseHttpService],
    exports: [EventHttpService, EventPhaseHttpService],
    imports: [EventDomainModule],
})
export class EventHttpModule {}
