import { Injectable } from '@nestjs/common';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type {
    IResponsePaginationReturn,
    IResponseReturn,
} from '@common/response/interfaces/response.interface';
import { CheckinDomain } from '@modules/checkin/domains/checkin.domain';
import type { CheckinDto } from '@modules/checkin/dtos/checkin.dto';
import type { CheckinCreateRequestDto } from '@modules/checkin/dtos/request/checkin.create.request.dto';
import type { CheckinGetRequestDto } from '@modules/checkin/dtos/request/checkin.get.request.dto';
import type { CheckinStaffListRequestDto } from '@modules/checkin/dtos/request/checkin.staff-list.request.dto';
import { CheckinUtil } from '@modules/checkin/utils/checkin.util';

@Injectable()
export class CheckinHttpService {
    constructor(
        private readonly checkinDomain: CheckinDomain,
        private readonly checkinUtil: CheckinUtil,
        private readonly paginationService: PaginationService,
    ) {}

    async getListOffsetByStaff(
        query: CheckinStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<CheckinDto>> {
        const params = this.paginationService.offset(query);
        const { data, ...others } =
            await this.checkinDomain.getListOffsetByStaff(params);
        const items = data.map(checkin => this.checkinUtil.mapDto(checkin));

        return { data: items, ...others };
    }

    async getOneById({
        id,
    }: CheckinGetRequestDto): Promise<IResponseReturn<CheckinDto>> {
        const checkin = await this.checkinDomain.getOneById(id);
        const data = this.checkinUtil.mapDto(checkin);

        return { data };
    }

    async create(
        dto: CheckinCreateRequestDto,
    ): Promise<IResponseReturn<CheckinDto>> {
        const checkin = await this.checkinDomain.create(dto);
        const data = this.checkinUtil.mapDto(checkin);

        return { data };
    }
}
