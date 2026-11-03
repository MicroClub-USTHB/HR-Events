import { Injectable } from '@nestjs/common';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type {
    IResponsePaginationReturn,
    IResponseReturn,
} from '@common/response/interfaces/response.interface';
import { PersonTypeDomain } from '@modules/person/domains/person.type.domain';
import type { PersonTypeDto } from '@modules/person/dtos/person.type.dto';
import type { PersonTypeCreateRequestDto } from '@modules/person/dtos/request/person.type.create.request.dto';
import type { PersonTypeGetRequestDto } from '@modules/person/dtos/request/person.type.get.request.dto';
import type { PersonTypeStaffListRequestDto } from '@modules/person/dtos/request/person.type.staff-list.request.dto';
import type { PersonTypeUpdateRequestDto } from '@modules/person/dtos/request/person.type.update.request.dto';
import { PersonTypeUtil } from '@modules/person/utils/person.type.util';

@Injectable()
export class PersonTypeHttpService {
    constructor(
        private readonly personTypeDomain: PersonTypeDomain,
        private readonly personTypeUtil: PersonTypeUtil,
        private readonly paginationService: PaginationService,
    ) {}

    async getListOffsetByStaff(
        query: PersonTypeStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<PersonTypeDto>> {
        const params = this.paginationService.offset(query);
        const { data, ...others } =
            await this.personTypeDomain.getListOffsetByStaff(params);
        const items = data.map(personType =>
            this.personTypeUtil.mapDto(personType),
        );

        return { data: items, ...others };
    }

    async getOneById({
        id,
    }: PersonTypeGetRequestDto): Promise<IResponseReturn<PersonTypeDto>> {
        const personType = await this.personTypeDomain.getOneById(id);
        const data = this.personTypeUtil.mapDto(personType);

        return { data };
    }

    async create(
        dto: PersonTypeCreateRequestDto,
    ): Promise<IResponseReturn<PersonTypeDto>> {
        const personType = await this.personTypeDomain.create(dto);
        const data = this.personTypeUtil.mapDto(personType);

        return { data };
    }

    async update(
        { id }: PersonTypeGetRequestDto,
        dto: PersonTypeUpdateRequestDto,
    ): Promise<IResponseReturn<PersonTypeDto>> {
        const personType = await this.personTypeDomain.update(id, dto);
        const data = this.personTypeUtil.mapDto(personType);

        return { data };
    }

    async archive({
        id,
    }: PersonTypeGetRequestDto): Promise<IResponseReturn<PersonTypeDto>> {
        const personType = await this.personTypeDomain.archive(id);
        const data = this.personTypeUtil.mapDto(personType);

        return { data };
    }
}
