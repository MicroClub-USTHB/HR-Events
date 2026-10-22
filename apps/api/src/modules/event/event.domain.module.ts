import { Module } from '@nestjs/common';
import { EventDomain } from '@modules/event/domains/event.domain';
import { EventRepositoryModule } from '@modules/event/event.repository.module';
import { EventUtil } from '@modules/event/utils/event.util';

@Module({
    controllers: [],
    providers: [EventDomain, EventUtil],
    exports: [EventDomain, EventUtil],
    imports: [EventRepositoryModule],
})
export class EventDomainModule {}
