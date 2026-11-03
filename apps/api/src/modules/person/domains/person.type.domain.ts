import { Injectable } from '@nestjs/common';
import { AppUnknownException } from '@app/exceptions/app.unknown.exception';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import { DatabaseUtil } from '@common/database/utils/database.util';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { PersonTypeCreateRequestDto } from '@modules/person/dtos/request/person.type.create.request.dto';
import type { PersonTypeUpdateRequestDto } from '@modules/person/dtos/request/person.type.update.request.dto';
import { PersonTypeArchivedException } from '@modules/person/exceptions/person.type.archived.exception';
import { PersonTypeBuiltinLockedException } from '@modules/person/exceptions/person.type.builtin-locked.exception';
import { PersonTypeNotFoundException } from '@modules/person/exceptions/person.type.not-found.exception';
import { PersonTypeNameTakenException } from '@modules/person/exceptions/person.type.name-taken.exception';
import type { IPersonType } from '@modules/person/interfaces/person.type.interface';
import { PersonTypeRepository } from '@modules/person/repositories/person.type.repository';

@Injectable()
export class PersonTypeDomain {
    constructor(
        private readonly personTypeRepository: PersonTypeRepository,
        private readonly databaseUtil: DatabaseUtil,
    ) {}

    private async renameWithUniqueGuard(
        id: string,
        name: string,
    ): Promise<IPersonType | null> {
        try {
            return await this.personTypeRepository.updateNameById(id, name);
        } catch (error) {
            const isNameTaken = this.databaseUtil.isUniqueViolation(error);
            if (isNameTaken) {
                throw new PersonTypeNameTakenException();
            }

            throw new AppUnknownException(error);
        }
    }

    async getListOffsetByStaff(
        params: IPaginationOffsetParams,
    ): Promise<IResponsePaginationReturn<IPersonType>> {
        return this.personTypeRepository.findWithPaginationOffsetByStaff(
            params,
        );
    }

    async getOneById(id: string): Promise<IPersonType> {
        const personType = await this.personTypeRepository.findOneById(id);
        if (!personType) {
            throw new PersonTypeNotFoundException();
        }

        return personType;
    }

    async assertUsable(id: string): Promise<IPersonType> {
        const personType = await this.getOneById(id);
        if (personType.archivedAt) {
            throw new PersonTypeArchivedException();
        }

        return personType;
    }

    async create(dto: PersonTypeCreateRequestDto): Promise<IPersonType> {
        try {
            return await this.personTypeRepository.create(dto.name);
        } catch (error) {
            const isNameTaken = this.databaseUtil.isUniqueViolation(error);
            if (isNameTaken) {
                throw new PersonTypeNameTakenException();
            }

            throw new AppUnknownException(error);
        }
    }

    async update(
        id: string,
        dto: PersonTypeUpdateRequestDto,
    ): Promise<IPersonType> {
        const personType = await this.assertUsable(id);
        if (personType.isBuiltin) {
            throw new PersonTypeBuiltinLockedException();
        }

        const renamed = await this.renameWithUniqueGuard(id, dto.name);
        // ponytail: the repository refuses built-in/archived rows, so a concurrent archive answers 404; re-check if the code matters.
        if (!renamed) {
            throw new PersonTypeNotFoundException();
        }

        return renamed;
    }

    async archive(id: string): Promise<IPersonType> {
        const personType = await this.getOneById(id);
        if (personType.isBuiltin) {
            throw new PersonTypeBuiltinLockedException();
        }
        if (personType.archivedAt) {
            return personType;
        }

        const archived = await this.personTypeRepository.archiveById(id);
        if (!archived) {
            throw new PersonTypeNotFoundException();
        }

        return archived;
    }
}
