import { Injectable } from '@nestjs/common';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type {
    IResponsePaginationReturn,
    IResponseReturn,
} from '@common/response/interfaces/response.interface';
import { StaffDomain } from '@modules/staff/domains/staff.domain';
import type { StaffDto } from '@modules/staff/dtos/staff.dto';
import type { StaffCreateRequestDto } from '@modules/staff/dtos/request/staff.create.request.dto';
import type { StaffGetRequestDto } from '@modules/staff/dtos/request/staff.get.request.dto';
import type { StaffStaffListRequestDto } from '@modules/staff/dtos/request/staff.staff-list.request.dto';
import type { StaffUpdateRequestDto } from '@modules/staff/dtos/request/staff.update.request.dto';
import { StaffUtil } from '@modules/staff/utils/staff.util';

@Injectable()
export class StaffHttpService {
    constructor(
        private readonly staffDomain: StaffDomain,
        private readonly staffUtil: StaffUtil,
        private readonly paginationService: PaginationService,
    ) {}

    async getListOffsetByStaff(
        query: StaffStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<StaffDto>> {
        const params = this.paginationService.offset(query);
        const { data, ...others } = await this.staffDomain.getListOffsetByStaff(
            params,
            {
                eventId: query.eventId,
                department: query.department,
                search: query.search,
            },
        );
        const items = data.map(staff => this.staffUtil.mapDto(staff));

        return { data: items, ...others };
    }

    async getOneById({
        id,
    }: StaffGetRequestDto): Promise<IResponseReturn<StaffDto>> {
        const staff = await this.staffDomain.getOneById(id);

        return { data: this.staffUtil.mapDto(staff) };
    }

    async create(
        dto: StaffCreateRequestDto,
    ): Promise<IResponseReturn<StaffDto>> {
        const staff = await this.staffDomain.create(dto);

        return { data: this.staffUtil.mapDto(staff) };
    }

    async update(
        { id }: StaffGetRequestDto,
        dto: StaffUpdateRequestDto,
    ): Promise<IResponseReturn<StaffDto>> {
        const staff = await this.staffDomain.update(id, dto);

        return { data: this.staffUtil.mapDto(staff) };
    }

    async archive({
        id,
    }: StaffGetRequestDto): Promise<IResponseReturn<StaffDto>> {
        const staff = await this.staffDomain.archive(id);

        return { data: this.staffUtil.mapDto(staff) };
    }
}
