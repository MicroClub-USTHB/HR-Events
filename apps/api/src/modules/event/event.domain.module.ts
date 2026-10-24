import { Module } from '@nestjs/common';
import { EventDomain } from '@modules/event/domains/event.domain';
import { EventPhaseDomain } from '@modules/event/domains/event.phase.domain';
import { EventRepositoryModule } from '@modules/event/event.repository.module';
import { EventPhaseUtil } from '@modules/event/utils/event.phase.util';
import { EventUtil } from '@modules/event/utils/event.util';

@Module({
    controllers: [],
    providers: [EventDomain, EventPhaseDomain, EventUtil, EventPhaseUtil],
    exports: [EventDomain, EventPhaseDomain, EventUtil, EventPhaseUtil],
    imports: [EventRepositoryModule],
})
export class EventDomainModule {}
