import type {
    ReviewBulkResultDto as ContractReviewBulkResultDto,
    ReviewDecideBulkRequestDto as ContractReviewDecideBulkRequestDto,
    ReviewDecideRequestDto as ContractReviewDecideRequestDto,
    ReviewDecideResponseDto as ContractReviewDecideResponseDto,
    ReviewDecisionDto as ContractReviewDecisionDto,
    ReviewAddDirectlyRequestDto as ContractReviewAddDirectlyRequestDto,
} from '@hr-event/contracts';
import type {
    ReviewBulkResultDto,
    ReviewDecideResponseDto,
    ReviewDto,
} from '@modules/review/dtos/review.dto';
import type { ReviewDecideRequestDto } from '@modules/review/dtos/request/review.decide.request.dto';
import type { ReviewDecideBulkRequestDto } from '@modules/review/dtos/request/review.decide-bulk.request.dto';
import type { ReviewAddDirectlyRequestDto } from '@modules/review/dtos/request/review.add-directly.request.dto';

describe('review dtos (parity)', () => {
    it('matches the contract decision shape', () => {
        expectTypeOf<ReviewDto>().toExtend<ContractReviewDecisionDto>();
    });

    it('matches the contract decision response shape', () => {
        expectTypeOf<ReviewDecideResponseDto>().toExtend<ContractReviewDecideResponseDto>();
    });

    it('matches the contract decide body shape', () => {
        expectTypeOf<ReviewDecideRequestDto>().toExtend<ContractReviewDecideRequestDto>();
    });

    it('matches the contract bulk body shape', () => {
        expectTypeOf<ReviewDecideBulkRequestDto>().toExtend<ContractReviewDecideBulkRequestDto>();
    });

    it('matches the contract bulk response shape', () => {
        expectTypeOf<ReviewBulkResultDto>().toExtend<ContractReviewBulkResultDto>();
    });

    it('matches the contract add-directly body shape', () => {
        expectTypeOf<ReviewAddDirectlyRequestDto>().toExtend<ContractReviewAddDirectlyRequestDto>();
    });
});
