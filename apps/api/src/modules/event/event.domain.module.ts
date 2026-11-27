import { Module } from '@nestjs/common';
import { MultiaiModule } from '@common/multiai/multiai.module';
import { EventDomain } from '@modules/event/domains/event.domain';
import { EventMultiaiSyncDomain } from '@modules/event/domains/event.multiai-sync.domain';
import { EventRepositoryModule } from '@modules/event/event.repository.module';
import { EventUtil } from '@modules/event/utils/event.util';

@Module({
    controllers: [],
    providers: [EventDomain, EventMultiaiSyncDomain, EventUtil],
    exports: [EventDomain, EventMultiaiSyncDomain, EventUtil],
    imports: [EventRepositoryModule, MultiaiModule],
})
export class EventDomainModule {}
