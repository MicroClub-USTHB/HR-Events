import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { EventCreateRequestDto } from '@modules/event/dtos/request/event.create.request.dto';
import type {
    IEvent,
    IEventUpdateData,
} from '@modules/event/interfaces/event.interface';

export interface IEventListOptions {
    includeArchived: boolean;
    phaseId?: string;
    search?: string;
}

export interface IEventRepository {
    findWithPaginationOffsetByStaff(
        params: IPaginationOffsetParams,
        options: IEventListOptions,
    ): Promise<IResponsePaginationReturn<IEvent>>;
    findOneById(id: string): Promise<IEvent | null>;
    create(
        dto: EventCreateRequestDto,
        createdBy: string | null,
    ): Promise<IEvent>;
    updateById(id: string, data: IEventUpdateData): Promise<IEvent | null>;
    archiveById(id: string): Promise<IEvent | null>;
}
