import { Injectable } from '@nestjs/common';
import type { TeamDto } from '@modules/team/dtos/team.dto';
import type { ITeam } from '@modules/team/interfaces/team.interface';

@Injectable()
export class TeamUtil {
    mapDto(team: ITeam): TeamDto {
        return {
            id: team.id,
            eventId: team.eventId,
            name: team.name,
            description: team.description,
            archivedAt: team.archivedAt?.toISOString() ?? null,
            approvedAt: team.approvedAt?.toISOString() ?? null,
        };
    }
}
