import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import type { AppBaseException } from '@app/exceptions/app.base.exception';
import type { reviewDecisionTable } from '@modules/review/tables/review.decision.table';

export type IReviewDecision = InferSelectModel<typeof reviewDecisionTable>;

export type IReviewDecisionInsertData = InferInsertModel<
    typeof reviewDecisionTable
>;

/** A recorded decision plus the stage the event person now sits at. */
export interface IReviewDecisionResolved extends IReviewDecision {
    stageId: string;
}

/** One item of a bulk decision: recorded, or the typed failure that stopped it. */
export type IReviewBulkItemOutcome =
    | { ok: true; decision: IReviewDecisionResolved }
    | { ok: false; error: AppBaseException };
