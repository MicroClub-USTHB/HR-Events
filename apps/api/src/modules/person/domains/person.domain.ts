import { Injectable } from '@nestjs/common';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { PersonCreateRequestDto } from '@modules/person/dtos/request/person.create.request.dto';
import { PersonNotFoundException } from '@modules/person/exceptions/person.not-found.exception';
import type { IPerson } from '@modules/person/interfaces/person.interface';
import { PersonRepository } from '@modules/person/repositories/person.repository';

@Injectable()
export class PersonDomain {
    constructor(private readonly personRepository: PersonRepository) {}

    async getListOffsetByStaff(
        params: IPaginationOffsetParams,
    ): Promise<IResponsePaginationReturn<IPerson>> {
        return this.personRepository.findWithPaginationOffsetByStaff(params);
    }

    async getOneById(id: string): Promise<IPerson> {
        const person = await this.personRepository.findOneById(id);
        if (!person) {
            throw new PersonNotFoundException();
        }

        return person;
    }

    async create(dto: PersonCreateRequestDto): Promise<IPerson> {
        return this.personRepository.create(dto);
    }
}
