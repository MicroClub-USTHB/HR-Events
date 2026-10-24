import { Injectable } from '@nestjs/common';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type {
    IResponsePaginationReturn,
    IResponseReturn,
} from '@common/response/interfaces/response.interface';
import { PersonDomain } from '@modules/person/domains/person.domain';
import type { PersonDto } from '@modules/person/dtos/person.dto';
import type { PersonCreateRequestDto } from '@modules/person/dtos/request/person.create.request.dto';
import type { PersonGetRequestDto } from '@modules/person/dtos/request/person.get.request.dto';
import type { PersonStaffListRequestDto } from '@modules/person/dtos/request/person.staff-list.request.dto';
import { PersonUtil } from '@modules/person/utils/person.util';

@Injectable()
export class PersonHttpService {
    constructor(
        private readonly personDomain: PersonDomain,
        private readonly personUtil: PersonUtil,
        private readonly paginationService: PaginationService,
    ) {}

    async getListOffsetByStaff(
        query: PersonStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<PersonDto>> {
        const params = this.paginationService.offset(query);
        const { data, ...others } =
            await this.personDomain.getListOffsetByStaff(params);
        const items = data.map(person => this.personUtil.mapDto(person));

        return { data: items, ...others };
    }

    async getOneById({
        id,
    }: PersonGetRequestDto): Promise<IResponseReturn<PersonDto>> {
        const person = await this.personDomain.getOneById(id);
        const data = this.personUtil.mapDto(person);

        return { data };
    }

    async create(
        dto: PersonCreateRequestDto,
    ): Promise<IResponseReturn<PersonDto>> {
        const person = await this.personDomain.create(dto);
        const data = this.personUtil.mapDto(person);

        return { data };
    }
}
