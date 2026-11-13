import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type {
    IAnswer,
    IAnswerInsert,
    IIngestCursor,
    ISubmission,
    ISubmissionInsert,
    ISubmissionListFilters,
} from '@modules/submission/interfaces/submission.interface';

export interface ISubmissionRepository {
    findWithPaginationOffsetByStaff(
        params: IPaginationOffsetParams,
        filters?: ISubmissionListFilters,
    ): Promise<IResponsePaginationReturn<ISubmission>>;
    findOneById(id: string): Promise<ISubmission | null>;
    findAnswersBySubmissionIds(submissionIds: string[]): Promise<IAnswer[]>;
    findAnswersBySubmissionId(submissionId: string): Promise<IAnswer[]>;
    findHistoryByEventPersonId(
        formId: string,
        eventPersonId: string,
    ): Promise<ISubmission[]>;
    findHistoryByEmail(formId: string, email: string): Promise<ISubmission[]>;
    findOneByMcidSubmissionIdInTx(
        tx: IDatabaseTransactionClient,
        mcidSubmissionId: string,
    ): Promise<ISubmission | null>;
    findOneByClientRefInTx(
        tx: IDatabaseTransactionClient,
        clientRef: string,
    ): Promise<ISubmission | null>;
    findCursorByFormId(formId: string): Promise<IIngestCursor | null>;
    findCursorByFormIdInTx(
        tx: IDatabaseTransactionClient,
        formId: string,
    ): Promise<IIngestCursor | null>;
    upsertCursor(
        formId: string,
        cursor: string,
        lastError: string | null,
    ): Promise<IIngestCursor>;
    upsertCursorInTx(
        tx: IDatabaseTransactionClient,
        formId: string,
        cursor: string,
        lastError: string | null,
    ): Promise<IIngestCursor>;
    create(dto: ISubmissionInsert): Promise<ISubmission>;
    createInTx(
        tx: IDatabaseTransactionClient,
        dto: ISubmissionInsert,
    ): Promise<ISubmission>;
    createAnswersInTx(
        tx: IDatabaseTransactionClient,
        answers: IAnswerInsert[],
    ): Promise<IAnswer[]>;
    demotePreviousSubmissionsInTx(
        tx: IDatabaseTransactionClient,
        formId: string,
        eventPersonId: string,
    ): Promise<void>;
    tryAcquireAdvisoryLockInTx(
        tx: IDatabaseTransactionClient,
        formId: string,
    ): Promise<boolean>;
    findLastErrorByFormId(formId: string): Promise<string | null>;
    findLastPulledAtByFormId(formId: string): Promise<Date | null>;
}
