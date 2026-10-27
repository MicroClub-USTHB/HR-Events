import { Module } from '@nestjs/common';
import { EventPhaseRepository } from '@modules/event/repositories/event.phase.repository';
import { EventRepository } from '@modules/event/repositories/event.repository';
import { EventSearchUtil } from '@modules/event/utils/event.search.util';

@Module({
    controllers: [],
    providers: [EventRepository, EventPhaseRepository, EventSearchUtil],
    exports: [EventRepository, EventPhaseRepository],
    imports: [],
})
export class EventRepositoryModule {}
