import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { CheckinCreateRequestDto } from '@modules/checkin/dtos/request/checkin.create.request.dto';
import type { ICheckin } from '@modules/checkin/interfaces/checkin.interface';

export interface ICheckinRepository {
    findWithPaginationOffsetByStaff(
        params: IPaginationOffsetParams,
    ): Promise<IResponsePaginationReturn<ICheckin>>;
    findOneById(id: string): Promise<ICheckin | null>;
    create(dto: CheckinCreateRequestDto): Promise<ICheckin>;
}
