import { Injectable } from '@nestjs/common';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type {
    IResponsePaginationReturn,
    IResponseReturn,
} from '@common/response/interfaces/response.interface';
import type { CheckinAttendanceDto } from '@modules/checkin/dtos/checkin.attendance.dto';
import type { CheckinCodeDto } from '@modules/checkin/dtos/checkin.code.dto';
import type { CheckinReissueDto } from '@modules/checkin/dtos/checkin.reissue.dto';
import type { CheckinCodeRequestDto } from '@modules/checkin/dtos/request/checkin.code.request.dto';
import type { CheckinScanDto } from '@modules/checkin/dtos/checkin.scan.dto';
import type { CheckinReissueRequestDto } from '@modules/checkin/dtos/request/checkin.reissue.request.dto';
import type { CheckinScanRequestDto } from '@modules/checkin/dtos/request/checkin.scan.request.dto';
import type { CheckinStaffListRequestDto } from '@modules/checkin/dtos/request/checkin.staff-list.request.dto';
import { CheckinDomain } from '@modules/checkin/domains/checkin.domain';
import { CheckinUtil } from '@modules/checkin/utils/checkin.util';

@Injectable()
export class CheckinHttpService {
    constructor(
        private readonly checkinDomain: CheckinDomain,
        private readonly checkinUtil: CheckinUtil,
        private readonly paginationService: PaginationService,
    ) {}

    async scan(
        dto: CheckinScanRequestDto,
        scannerId: string,
    ): Promise<IResponseReturn<CheckinScanDto>> {
        const outcome = await this.checkinDomain.scan(dto, scannerId);

        return { data: this.checkinUtil.mapScan(outcome) };
    }

    async getListOffsetByStaff(
        query: CheckinStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<CheckinAttendanceDto>> {
        const params = this.paginationService.offset(query);
        const { data, ...others } =
            await this.checkinDomain.getListOffsetByStaff(
                params,
                query.eventId,
            );

        return {
            data: data.map(a => this.checkinUtil.mapAttendance(a)),
            ...others,
        };
    }

    async reissue(
        params: CheckinReissueRequestDto,
    ): Promise<IResponseReturn<CheckinReissueDto>> {
        const reissue = await this.checkinDomain.reissue(params.eventPersonId);

        return { data: this.checkinUtil.mapReissue(reissue) };
    }

    async getCode(
        params: CheckinCodeRequestDto,
    ): Promise<IResponseReturn<CheckinCodeDto>> {
        const code = await this.checkinDomain.getCode(params.eventPersonId);

        return { data: this.checkinUtil.mapCode(code) };
    }
}
