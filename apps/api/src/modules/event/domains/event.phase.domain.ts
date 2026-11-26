import { Injectable } from '@nestjs/common';
import { DatabaseUtil } from '@common/database/utils/database.util';
import { AppUnknownException } from '@app/exceptions/app.unknown.exception';
import { EventPhaseListMaxLength } from '@modules/event/constants/event.phase.constant';
import type { EventPhaseCreateRequestDto } from '@modules/event/dtos/request/event.phase.create.request.dto';
import type { EventPhaseReorderRequestDto } from '@modules/event/dtos/request/event.phase.reorder.request.dto';
import { EventPhaseInUseException } from '@modules/event/exceptions/event.phase.in-use.exception';
import { EventPhaseListFullException } from '@modules/event/exceptions/event.phase.list-full.exception';
import { EventPhaseNameTakenException } from '@modules/event/exceptions/event.phase.name-taken.exception';
import { EventPhaseNotFoundException } from '@modules/event/exceptions/event.phase.not-found.exception';
import { EventPhaseReorderInvalidException } from '@modules/event/exceptions/event.phase.reorder-invalid.exception';
import type {
    IEventPhase,
    IEventPhaseReorderItem,
} from '@modules/event/interfaces/event.phase.interface';
import { EventPhaseRepository } from '@modules/event/repositories/event.phase.repository';

@Injectable()
export class EventPhaseDomain {
    constructor(
        private readonly eventPhaseRepository: EventPhaseRepository,
        private readonly databaseUtil: DatabaseUtil,
    ) {}

    private validateOrder(ids: string[], phases: IEventPhase[]): void {
        const knownIds = new Set(phases.map(phase => phase.id));
        const unknownId = ids.find(id => !knownIds.has(id));
        if (unknownId) {
            throw new EventPhaseNotFoundException();
        }
        if (ids.length !== phases.length || new Set(ids).size !== ids.length) {
            throw new EventPhaseReorderInvalidException();
        }
    }

    private async updateName(id: string, name: string): Promise<IEventPhase> {
        let phase: IEventPhase | null = null;
        try {
            phase = await this.eventPhaseRepository.updateNameById(id, name);
        } catch (error) {
            if (this.databaseUtil.isUniqueViolation(error)) {
                throw new EventPhaseNameTakenException();
            }
            throw new AppUnknownException(error);
        }
        if (!phase) {
            throw new EventPhaseNotFoundException();
        }

        return phase;
    }

    async getListOrderedByStaff(): Promise<IEventPhase[]> {
        return this.eventPhaseRepository.findOrderedByStaff();
    }

    async create(dto: EventPhaseCreateRequestDto): Promise<IEventPhase> {
        let created: IEventPhase | null = null;
        try {
            created = await this.eventPhaseRepository.create(
                dto.name,
                EventPhaseListMaxLength,
            );
        } catch (error) {
            if (this.databaseUtil.isUniqueViolation(error)) {
                throw new EventPhaseNameTakenException();
            }
            throw new AppUnknownException(error);
        }
        if (!created) {
            throw new EventPhaseListFullException();
        }

        return created;
    }

    async rename(
        id: string,
        dto: EventPhaseCreateRequestDto,
    ): Promise<IEventPhase> {
        const current = await this.eventPhaseRepository.findOneById(id);
        if (!current) {
            throw new EventPhaseNotFoundException();
        }

        return this.updateName(id, dto.name);
    }

    async reorder(dto: EventPhaseReorderRequestDto): Promise<IEventPhase[]> {
        const phases = await this.eventPhaseRepository.findOrderedByStaff();
        this.validateOrder(dto.phases, phases);
        const items: IEventPhaseReorderItem[] = dto.phases.map((id, index) => ({
            id,
            position: index + 1,
        }));
        await this.eventPhaseRepository.reorder(items);

        return this.eventPhaseRepository.findOrderedByStaff();
    }

    async deleteOneById(id: string): Promise<IEventPhase> {
        let deleted: IEventPhase | null = null;
        try {
            deleted = await this.eventPhaseRepository.deleteOneById(id);
        } catch (error) {
            if (this.databaseUtil.isForeignKeyViolation(error)) {
                throw new EventPhaseInUseException();
            }
            throw new AppUnknownException(error);
        }
        if (!deleted) {
            throw new EventPhaseNotFoundException();
        }

        return deleted;
    }
}
