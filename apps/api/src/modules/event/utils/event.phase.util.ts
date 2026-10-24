import { Injectable } from '@nestjs/common';
import type { EventPhaseDto } from '@modules/event/dtos/event.phase.dto';
import type { IEventPhase } from '@modules/event/interfaces/event.phase.interface';

@Injectable()
export class EventPhaseUtil {
    mapDto(phase: IEventPhase): EventPhaseDto {
        return {
            id: phase.id,
            name: phase.name,
            position: phase.position,
        };
    }
}
