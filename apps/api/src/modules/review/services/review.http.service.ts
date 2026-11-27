import { Injectable } from '@nestjs/common';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type {
    IResponsePaginationReturn,
    IResponseReturn,
} from '@common/response/interfaces/response.interface';
import { ReviewDomain } from '@modules/review/domains/review.domain';
import type {
    ReviewBulkItemResultDto,
    ReviewBulkResultDto,
    ReviewDecideResponseDto,
    ReviewDto,
    ReviewReopenItemResultDto,
    ReviewReopenResultDto,
} from '@modules/review/dtos/review.dto';
import type { ReviewAddDirectlyRequestDto } from '@modules/review/dtos/request/review.add-directly.request.dto';
import type { ReviewDecideBulkRequestDto } from '@modules/review/dtos/request/review.decide-bulk.request.dto';
import type { ReviewDecideRequestDto } from '@modules/review/dtos/request/review.decide.request.dto';
import type { ReviewReopenRequestDto } from '@modules/review/dtos/request/review.reopen.request.dto';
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
            await this.reviewDomain.getListOffsetByStaff(params, {
                eventId: query.eventId,
                eventPersonId: query.eventPersonId,
            });
        const items = data.map(decision => this.reviewUtil.mapDto(decision));

        return { data: items, ...others };
    }

    async decide(
        dto: ReviewDecideRequestDto,
        actor: string,
    ): Promise<IResponseReturn<ReviewDecideResponseDto>> {
        const decision = await this.reviewDomain.decide(dto, actor);
        const data = this.reviewUtil.mapDecideDto(decision);

        return { data };
    }

    async decideBulk(
        dto: ReviewDecideBulkRequestDto,
        actor: string,
    ): Promise<IResponseReturn<ReviewBulkResultDto>> {
        const outcomes = await this.reviewDomain.decideBulk(dto, actor);
        const results: ReviewBulkItemResultDto[] = outcomes.map(outcome =>
            outcome.ok
                ? {
                      ok: true,
                      decision: this.reviewUtil.mapDecideDto(outcome.decision),
                  }
                : { ok: false, error: this.reviewUtil.mapError(outcome.error) },
        );

        return { data: { results } };
    }

    async reopen(
        dto: ReviewReopenRequestDto,
        actor: string,
    ): Promise<IResponseReturn<ReviewReopenResultDto>> {
        const outcomes = await this.reviewDomain.reopenBulk(dto, actor);
        const results: ReviewReopenItemResultDto[] = outcomes.map(outcome =>
            outcome.ok
                ? {
                      ok: true,
                      eventPersonId: outcome.eventPersonId,
                      stageId: outcome.stageId,
                  }
                : { ok: false, error: this.reviewUtil.mapError(outcome.error) },
        );

        return { data: { results } };
    }

    async addDirectly(
        dto: ReviewAddDirectlyRequestDto,
        actor: string,
    ): Promise<IResponseReturn<ReviewDecideResponseDto>> {
        const decision = await this.reviewDomain.addDirectly(dto, actor);
        const data = this.reviewUtil.mapDecideDto(decision);

        return { data };
    }
}
