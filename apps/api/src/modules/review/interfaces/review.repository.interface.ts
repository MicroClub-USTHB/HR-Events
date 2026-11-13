import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type {
    IReviewDecision,
    IReviewDecisionInsertData,
} from '@modules/review/interfaces/review.interface';

export interface IReviewListOptions {
    eventId?: string;
    eventPersonId?: string;
}

export interface IReviewRepository {
    findWithPaginationOffsetByStaff(
        params: IPaginationOffsetParams,
        options: IReviewListOptions,
    ): Promise<IResponsePaginationReturn<IReviewDecision>>;
    createInTx(
        tx: IDatabaseTransactionClient,
        data: IReviewDecisionInsertData,
    ): Promise<IReviewDecision>;
}
