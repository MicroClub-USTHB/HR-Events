import { Injectable } from '@nestjs/common';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type {
    IResponsePaginationReturn,
    IResponseReturn,
} from '@common/response/interfaces/response.interface';
import { FormDomain } from '@modules/form/domains/form.domain';
import type { FormDto } from '@modules/form/dtos/form.dto';
import type { FormCreateRequestDto } from '@modules/form/dtos/request/form.create.request.dto';
import type { FormGetRequestDto } from '@modules/form/dtos/request/form.get.request.dto';
import type { FormStaffListRequestDto } from '@modules/form/dtos/request/form.staff-list.request.dto';
import { FormUtil } from '@modules/form/utils/form.util';

@Injectable()
export class FormHttpService {
    constructor(
        private readonly formDomain: FormDomain,
        private readonly formUtil: FormUtil,
        private readonly paginationService: PaginationService,
    ) {}

    async getListOffsetByStaff(
        query: FormStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<FormDto>> {
        const params = this.paginationService.offset(query);
        const { data, ...others } =
            await this.formDomain.getListOffsetByStaff(params);
        const items = data.map(form => this.formUtil.mapDto(form));

        return { data: items, ...others };
    }

    async getOneById({
        id,
    }: FormGetRequestDto): Promise<IResponseReturn<FormDto>> {
        const form = await this.formDomain.getOneById(id);
        const data = this.formUtil.mapDto(form);

        return { data };
    }

    async create(dto: FormCreateRequestDto): Promise<IResponseReturn<FormDto>> {
        const form = await this.formDomain.create(dto);
        const data = this.formUtil.mapDto(form);

        return { data };
    }
}
