import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { EventCreateRequestDto } from '@modules/event/dtos/request/event.create.request.dto';
import type { IEvent } from '@modules/event/interfaces/event.interface';

export interface IEventRepository {
    findWithPaginationOffsetByStaff(
        params: IPaginationOffsetParams,
        includeArchived: boolean,
    ): Promise<IResponsePaginationReturn<IEvent>>;
    findOneById(id: string): Promise<IEvent | null>;
    create(dto: EventCreateRequestDto): Promise<IEvent>;
}
