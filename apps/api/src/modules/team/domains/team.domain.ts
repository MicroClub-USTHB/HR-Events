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
import { TeamKindLockedException } from '@modules/team/exceptions/team.kind-locked.exception';
import { TeamNameTakenException } from '@modules/team/exceptions/team.name-taken.exception';
import { TeamNotFoundException } from '@modules/team/exceptions/team.not-found.exception';
import type {
    ITeam,
    ITeamUpdateData,
} from '@modules/team/interfaces/team.interface';
import type { ITeamListOptions } from '@modules/team/interfaces/team.repository.interface';
import { TeamRepository } from '@modules/team/repositories/team.repository';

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
            return await this.teamRepository.create(dto);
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
        if (dto.kind !== undefined && dto.kind !== team.kind) {
            throw new TeamKindLockedException();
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
}
