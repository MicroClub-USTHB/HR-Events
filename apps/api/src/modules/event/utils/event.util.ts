import { Injectable } from '@nestjs/common';
import type { EventDto } from '@modules/event/dtos/event.dto';
import type { IEvent } from '@modules/event/interfaces/event.interface';

@Injectable()
export class EventUtil {
    mapDto(event: IEvent): EventDto {
        return {
            id: event.id,
            name: event.name,
            startsAt: event.startsAt.toISOString(),
            endsAt: event.endsAt.toISOString(),
            location: event.location,
            description: event.description,
            isTeamBased: event.isTeamBased,
            discordInviteUrl: event.discordInviteUrl,
            registrationStatus: event.registrationStatus,
            archivedAt: event.archivedAt?.toISOString() ?? null,
        };
    }
}
