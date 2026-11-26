import { Module } from '@nestjs/common';
import { EventPhaseRepository } from '@modules/event/repositories/event.phase.repository';
import { EventMultiaiOutboxRepository } from '@modules/event/repositories/event.multiai-outbox.repository';
import { EventRepository } from '@modules/event/repositories/event.repository';
import { EventSearchUtil } from '@modules/event/utils/event.search.util';

@Module({
    controllers: [],
    providers: [
        EventRepository,
        EventPhaseRepository,
        EventMultiaiOutboxRepository,
        EventSearchUtil,
    ],
    exports: [
        EventRepository,
        EventPhaseRepository,
        EventMultiaiOutboxRepository,
    ],
    imports: [],
})
export class EventRepositoryModule {}
