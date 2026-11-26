import { Module } from '@nestjs/common';
import { WorkerModule } from '@common/worker/worker.module';
import { EventDomainModule } from '@modules/event/event.domain.module';
import { EventHttpService } from '@modules/event/services/event.http.service';
import { EventMultiaiOutboxWorkerService } from '@modules/event/services/event.multiai-outbox-worker.service';
import { EventPhaseHttpService } from '@modules/event/services/event.phase.http.service';

@Module({
    controllers: [],
    providers: [
        EventHttpService,
        EventPhaseHttpService,
        EventMultiaiOutboxWorkerService,
    ],
    exports: [
        EventHttpService,
        EventPhaseHttpService,
        EventMultiaiOutboxWorkerService,
    ],
    imports: [EventDomainModule, WorkerModule],
})
export class EventHttpModule {}
