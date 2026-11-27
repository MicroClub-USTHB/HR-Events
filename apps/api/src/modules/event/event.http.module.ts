import { Module } from '@nestjs/common';
import { WorkerModule } from '@common/worker/worker.module';
import { EventDomainModule } from '@modules/event/event.domain.module';
import { EventHttpService } from '@modules/event/services/event.http.service';
import { EventMultiaiOutboxWorkerService } from '@modules/event/services/event.multiai-outbox-worker.service';

@Module({
    controllers: [],
    providers: [EventHttpService, EventMultiaiOutboxWorkerService],
    exports: [EventHttpService, EventMultiaiOutboxWorkerService],
    imports: [EventDomainModule, WorkerModule],
})
export class EventHttpModule {}
