import { describe, expect, expectTypeOf, it } from 'vitest';
import type {
    RegistrationOutboxStatus as ContractRegistrationOutboxStatus,
    SubmissionDetailDto as ContractSubmissionDetailDto,
    SubmissionListItemDto as ContractSubmissionListItemDto,
    SubmissionPullResponseDto as ContractSubmissionPullResponseDto,
    SubmissionStatusDto as ContractSubmissionStatusDto,
    SubmitAnswersRequestDto as ContractSubmitAnswersRequestDto,
    SubmitAnswersResponseDto as ContractSubmitAnswersResponseDto,
} from '@hr-event/contracts';
import { EnumSubmissionStatusCodeError as ContractStatusCodes } from '@hr-event/contracts';
import type { SubmissionSubmitBodyDto } from '@modules/submission/dtos/request/submission.submit.request.dto';
import type { SubmissionDetailDto } from '@modules/submission/dtos/submission.detail.dto';
import type { SubmissionListItemDto } from '@modules/submission/dtos/submission.list-item.dto';
import type { SubmissionPullResponseDto } from '@modules/submission/dtos/submission.pull-response.dto';
import type { SubmissionStatusDto } from '@modules/submission/dtos/submission.status.dto';
import type { SubmitAnswersResponseDto } from '@modules/submission/dtos/submission.submit-response.dto';
import { EnumRegistrationOutboxStatus } from '@modules/submission/enums/submission.registration-outbox-status.enum';
import { EnumSubmissionStatusCodeError } from '@modules/submission/enums/submission.status-code.enum';

describe('Submission DTOs', () => {
    it('match the wire types in @hr-event/contracts', () => {
        expectTypeOf<SubmissionSubmitBodyDto>().toExtend<ContractSubmitAnswersRequestDto>();
        expectTypeOf<SubmitAnswersResponseDto>().toExtend<ContractSubmitAnswersResponseDto>();
        expectTypeOf<SubmissionStatusDto>().toExtend<ContractSubmissionStatusDto>();
        expectTypeOf<SubmissionPullResponseDto>().toExtend<ContractSubmissionPullResponseDto>();
        expectTypeOf<SubmissionListItemDto>().toExtend<ContractSubmissionListItemDto>();
        expectTypeOf<SubmissionDetailDto>().toExtend<ContractSubmissionDetailDto>();
        expectTypeOf<EnumRegistrationOutboxStatus>().toExtend<ContractRegistrationOutboxStatus>();
    });

    it('share status codes with @hr-event/contracts', () => {
        expect(EnumSubmissionStatusCodeError).toBe(ContractStatusCodes);
    });
});
