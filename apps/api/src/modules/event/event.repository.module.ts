import { Module } from '@nestjs/common';
import { EventMultiaiOutboxRepository } from '@modules/event/repositories/event.multiai-outbox.repository';
import { EventRepository } from '@modules/event/repositories/event.repository';
import { EventSearchUtil } from '@modules/event/utils/event.search.util';

@Module({
    controllers: [],
    providers: [EventRepository, EventMultiaiOutboxRepository, EventSearchUtil],
    exports: [EventRepository, EventMultiaiOutboxRepository],
    imports: [],
})
export class EventRepositoryModule {}
