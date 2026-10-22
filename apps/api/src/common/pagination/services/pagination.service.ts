import { Injectable } from '@nestjs/common';
import type { PaginationOffsetQueryDto } from '@common/pagination/dtos/pagination.offset-query.dto';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';

@Injectable()
export class PaginationService {
    offset({
        page,
        pageSize,
    }: PaginationOffsetQueryDto): IPaginationOffsetParams {
        return {
            page,
            pageSize,
            limit: pageSize,
            offset: (page - 1) * pageSize,
        };
    }

    toResponse<T>(
        data: T[],
        total: number,
        { page, pageSize }: Pick<IPaginationOffsetParams, 'page' | 'pageSize'>,
    ): IResponsePaginationReturn<T> {
        return { data, total, page, pageSize };
    }
}
