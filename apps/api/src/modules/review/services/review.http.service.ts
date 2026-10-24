import { Injectable } from '@nestjs/common';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type {
    IResponsePaginationReturn,
    IResponseReturn,
} from '@common/response/interfaces/response.interface';
import { ReviewDomain } from '@modules/review/domains/review.domain';
import type { ReviewDto } from '@modules/review/dtos/review.dto';
import type { ReviewCreateRequestDto } from '@modules/review/dtos/request/review.create.request.dto';
import type { ReviewGetRequestDto } from '@modules/review/dtos/request/review.get.request.dto';
import type { ReviewStaffListRequestDto } from '@modules/review/dtos/request/review.staff-list.request.dto';
import { ReviewUtil } from '@modules/review/utils/review.util';

@Injectable()
export class ReviewHttpService {
    constructor(
        private readonly reviewDomain: ReviewDomain,
        private readonly reviewUtil: ReviewUtil,
        private readonly paginationService: PaginationService,
    ) {}

    async getListOffsetByStaff(
        query: ReviewStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<ReviewDto>> {
        const params = this.paginationService.offset(query);
        const { data, ...others } =
            await this.reviewDomain.getListOffsetByStaff(params);
        const items = data.map(review => this.reviewUtil.mapDto(review));

        return { data: items, ...others };
    }

    async getOneById({
        id,
    }: ReviewGetRequestDto): Promise<IResponseReturn<ReviewDto>> {
        const review = await this.reviewDomain.getOneById(id);
        const data = this.reviewUtil.mapDto(review);

        return { data };
    }

    async create(
        dto: ReviewCreateRequestDto,
    ): Promise<IResponseReturn<ReviewDto>> {
        const review = await this.reviewDomain.create(dto);
        const data = this.reviewUtil.mapDto(review);

        return { data };
    }
}
