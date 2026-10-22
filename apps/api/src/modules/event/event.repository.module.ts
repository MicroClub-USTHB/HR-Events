import { Module } from '@nestjs/common';
import { EventRepository } from '@modules/event/repositories/event.repository';

@Module({
    controllers: [],
    providers: [EventRepository],
    exports: [EventRepository],
    imports: [],
})
export class EventRepositoryModule {}
