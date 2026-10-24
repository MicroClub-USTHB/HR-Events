import { Module } from '@nestjs/common';
import { EventPhaseRepository } from '@modules/event/repositories/event.phase.repository';
import { EventRepository } from '@modules/event/repositories/event.repository';

@Module({
    controllers: [],
    providers: [EventRepository, EventPhaseRepository],
    exports: [EventRepository, EventPhaseRepository],
    imports: [],
})
export class EventRepositoryModule {}
