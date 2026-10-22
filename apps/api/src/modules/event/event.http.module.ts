import { Module } from '@nestjs/common';
import { EventDomainModule } from '@modules/event/event.domain.module';
import { EventHttpService } from '@modules/event/services/event.http.service';

@Module({
    controllers: [],
    providers: [EventHttpService],
    exports: [EventHttpService],
    imports: [EventDomainModule],
})
export class EventHttpModule {}
