import { Module } from '@nestjs/common';
import { MultiaiModule } from '@common/multiai/multiai.module';
import { EventDomain } from '@modules/event/domains/event.domain';
import { EventMultiaiSyncDomain } from '@modules/event/domains/event.multiai-sync.domain';
import { EventPhaseDomain } from '@modules/event/domains/event.phase.domain';
import { EventRepositoryModule } from '@modules/event/event.repository.module';
import { EventPhaseUtil } from '@modules/event/utils/event.phase.util';
import { EventUtil } from '@modules/event/utils/event.util';

@Module({
    controllers: [],
    providers: [
        EventDomain,
        EventPhaseDomain,
        EventMultiaiSyncDomain,
        EventUtil,
        EventPhaseUtil,
    ],
    exports: [
        EventDomain,
        EventPhaseDomain,
        EventMultiaiSyncDomain,
        EventUtil,
        EventPhaseUtil,
    ],
    imports: [EventRepositoryModule, MultiaiModule],
})
export class EventDomainModule {}
