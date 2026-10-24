import { Injectable } from '@nestjs/common';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { ReviewCreateRequestDto } from '@modules/review/dtos/request/review.create.request.dto';
import { ReviewNotFoundException } from '@modules/review/exceptions/review.not-found.exception';
import type { IReview } from '@modules/review/interfaces/review.interface';
import { ReviewRepository } from '@modules/review/repositories/review.repository';

@Injectable()
export class ReviewDomain {
    constructor(private readonly reviewRepository: ReviewRepository) {}

    async getListOffsetByStaff(
        params: IPaginationOffsetParams,
    ): Promise<IResponsePaginationReturn<IReview>> {
        return this.reviewRepository.findWithPaginationOffsetByStaff(params);
    }

    async getOneById(id: string): Promise<IReview> {
        const review = await this.reviewRepository.findOneById(id);
        if (!review) {
            throw new ReviewNotFoundException();
        }

        return review;
    }

    async create(dto: ReviewCreateRequestDto): Promise<IReview> {
        return this.reviewRepository.create(dto);
    }
}
