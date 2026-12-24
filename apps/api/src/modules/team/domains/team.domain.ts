import { Injectable } from '@nestjs/common';
import { DatabaseUtil } from '@common/database/utils/database.util';
import { AppUnknownException } from '@app/exceptions/app.unknown.exception';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import { EventArchivedException } from '@modules/event/exceptions/event.archived.exception';
import { EventDomain } from '@modules/event/domains/event.domain';
import type { TeamCreateRequestDto } from '@modules/team/dtos/request/team.create.request.dto';
import type { TeamUpdateRequestDto } from '@modules/team/dtos/request/team.update.request.dto';
import { TeamArchivedException } from '@modules/team/exceptions/team.archived.exception';
import { TeamNameTakenException } from '@modules/team/exceptions/team.name-taken.exception';
import { TeamNotFoundException } from '@modules/team/exceptions/team.not-found.exception';
import type {
    ITeam,
    ITeamUpdateData,
} from '@modules/team/interfaces/team.interface';
import type { ITeamListOptions } from '@modules/team/interfaces/team.repository.interface';
import { TeamRepository } from '@modules/team/repositories/team.repository';
import { TeamMatchThreshold } from '@modules/team/constants/team.constant';
import {
    findSimilarTeam,
    normalizeTeamName,
} from '@modules/team/utils/team.match.util';

@Injectable()
export class TeamDomain {
    constructor(
        private readonly teamRepository: TeamRepository,
        private readonly eventDomain: EventDomain,
        private readonly databaseUtil: DatabaseUtil,
    ) {}

    async getListOffsetByStaff(
        params: IPaginationOffsetParams,
        options: ITeamListOptions,
    ): Promise<IResponsePaginationReturn<ITeam>> {
        return this.teamRepository.findWithPaginationOffsetByStaff(
            params,
            options,
        );
    }

    async getOneById(id: string): Promise<ITeam> {
        const team = await this.teamRepository.findOneById(id);
        if (!team) {
            throw new TeamNotFoundException();
        }

        return team;
    }

    async create(dto: TeamCreateRequestDto): Promise<ITeam> {
        const event = await this.eventDomain.getOneById(dto.eventId);
        if (event.archivedAt) {
            throw new EventArchivedException();
        }
        try {
            // A team HR creates is shown on the registration form at once.
            return await this.teamRepository.create({
                ...dto,
                approvedAt: new Date(),
            });
        } catch (error) {
            if (this.databaseUtil.isUniqueViolation(error)) {
                throw new TeamNameTakenException();
            }
            throw new AppUnknownException(error);
        }
    }

    async update(id: string, dto: TeamUpdateRequestDto): Promise<ITeam> {
        const team = await this.getOneById(id);
        if (team.archivedAt) {
            throw new TeamArchivedException();
        }
        const event = await this.eventDomain.getOneById(team.eventId);
        if (event.archivedAt) {
            throw new EventArchivedException();
        }
        const data: ITeamUpdateData = {
            name: dto.name,
            description: dto.description,
        };
        const updated = await this.teamRepository
            .updateById(id, data)
            .catch((error: unknown) => {
                if (this.databaseUtil.isUniqueViolation(error)) {
                    throw new TeamNameTakenException();
                }
                throw new AppUnknownException(error);
            });
        if (!updated) {
            throw new TeamArchivedException();
        }

        return updated;
    }

    async archive(id: string): Promise<ITeam> {
        const team = await this.getOneById(id);
        if (team.archivedAt) {
            throw new TeamArchivedException();
        }
        const archived = await this.teamRepository.archiveById(id);
        if (!archived) {
            throw new TeamArchivedException();
        }

        return archived;
    }

    /**
     * Shows a team on the registration form's team list. Approving an approved team changes nothing.
     */
    async approve(id: string): Promise<ITeam> {
        const team = await this.getOneById(id);
        if (team.archivedAt) {
            throw new TeamArchivedException();
        }
        const event = await this.eventDomain.getOneById(team.eventId);
        if (event.archivedAt) {
            throw new EventArchivedException();
        }
        if (team.approvedAt) {
            return team;
        }
        const approved = await this.teamRepository.approveById(id);
        if (!approved) {
            throw new TeamArchivedException();
        }

        return approved;
    }

    /**
     * Names the registration form lists: the event's active teams HR approved. A team named on the form
     * and not approved yet is left out, but a teammate who types its name still joins it (`resolveByName`).
     */
    async getJoinableNames(eventId: string): Promise<string[]> {
        const teams = await this.teamRepository.findAllByEventId(eventId);
        return teams
            .filter(t => !t.archivedAt && t.approvedAt)
            .map(t => t.name);
    }

    /**
     * The event's team a typed name means, created when there is none. The name is compared the way a person means
     * it: case, accents, spacing and punctuation do not count, and a name alike enough to an existing team
     * (80%, see `teamNameSimilarity`) is that team, so a forgotten letter does not make a second team.
     * `typedName` is set when the person joined a team under another spelling, so HR can see what was typed.
     * `team` is null when the name belongs to an archived team: a participant cannot join or recreate it.
     * A team created here waits for HR approval before the form lists it; matching ignores approval.
     */
    async resolveByName(
        eventId: string,
        rawName: string,
    ): Promise<{ team: ITeam | null; typedName: string | null }> {
        const name = rawName.trim().replace(/\s+/g, ' ');
        const key = normalizeTeamName(name);
        const find = async (): Promise<{
            exact?: ITeam;
            similar?: ITeam;
        }> => {
            // Oldest first, so a tie between two alike names goes to the team that was there first.
            const teams = (
                await this.teamRepository.findAllByEventId(eventId)
            ).sort((x, y) => x.createdAt.getTime() - y.createdAt.getTime());
            const exact = teams.find(t => normalizeTeamName(t.name) === key);
            if (exact) {
                return { exact };
            }
            const similar = findSimilarTeam(
                name,
                teams.filter(t => !t.archivedAt),
                TeamMatchThreshold,
            );
            return { similar };
        };
        const resolved = (
            team: ITeam,
        ): { team: ITeam | null; typedName: string | null } => ({
            team: team.archivedAt ? null : team,
            typedName:
                team.name.toLowerCase() === name.toLowerCase() ? null : name,
        });

        const found = await find();
        if (found.exact) {
            return resolved(found.exact);
        }
        if (found.similar) {
            return resolved(found.similar);
        }
        try {
            const created = await this.teamRepository.create({
                eventId,
                name,
                description: '',
                approvedAt: null,
            });
            return { team: created, typedName: null };
        } catch (error) {
            // Another registration created it meanwhile: join that one.
            if (this.databaseUtil.isUniqueViolation(error)) {
                const again = await find();
                const match = again.exact ?? again.similar;
                return match
                    ? resolved(match)
                    : { team: null, typedName: null };
            }
            throw new AppUnknownException(error);
        }
    }

    /** Same as `resolveByName`, for a caller that only needs the team. */
    async findOrCreateByName(
        eventId: string,
        rawName: string,
    ): Promise<ITeam | null> {
        return (await this.resolveByName(eventId, rawName)).team;
    }

    async findByIds(ids: string[]): Promise<Map<string, ITeam>> {
        const teams = await this.teamRepository.findByIds(ids);
        return new Map(teams.map(t => [t.id, t]));
    }
}
