import { Injectable } from '@nestjs/common';
import type { AppBaseException } from '@app/exceptions/app.base.exception';
import type {
    ReviewBulkItemErrorDto,
    ReviewDecideResponseDto,
    ReviewDto,
} from '@modules/review/dtos/review.dto';
import type {
    IReviewDecision,
    IReviewDecisionResolved,
} from '@modules/review/interfaces/review.interface';

@Injectable()
export class ReviewUtil {
    mapDto(decision: IReviewDecision): ReviewDto {
        return {
            decisionId: decision.id,
            eventId: decision.eventId,
            eventPersonId: decision.eventPersonId,
            submissionId: decision.submissionId,
            outcome: decision.outcome as ReviewDto['outcome'],
            reason: decision.reason,
            source: decision.source as ReviewDto['source'],
            decidedBy: decision.decidedBy,
            decidedAt: decision.decidedAt.toISOString(),
        };
    }

    mapDecideDto(decision: IReviewDecisionResolved): ReviewDecideResponseDto {
        return {
            ...this.mapDto(decision),
            stageId: decision.stageId,
        };
    }

    mapError(error: AppBaseException): ReviewBulkItemErrorDto {
        return {
            module: error.module,
            statusCode: error.statusCode,
            statusCodeKey: error.statusCodeKey,
            httpStatus: error.httpStatus,
            message: error.message,
        };
    }
}
