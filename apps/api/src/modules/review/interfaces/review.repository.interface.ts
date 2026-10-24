import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { ReviewCreateRequestDto } from '@modules/review/dtos/request/review.create.request.dto';
import type { IReview } from '@modules/review/interfaces/review.interface';

export interface IReviewRepository {
    findWithPaginationOffsetByStaff(
        params: IPaginationOffsetParams,
    ): Promise<IResponsePaginationReturn<IReview>>;
    findOneById(id: string): Promise<IReview | null>;
    create(dto: ReviewCreateRequestDto): Promise<IReview>;
}
