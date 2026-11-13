import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type {
    IAnswer,
    IAnswerInsert,
    IIngestCursor,
    ISubmission,
    ISubmissionInsert,
} from '@modules/submission/interfaces/submission.interface';

export interface ISubmissionRepository {
    findWithPaginationOffsetByStaff(
        params: IPaginationOffsetParams,
    ): Promise<IResponsePaginationReturn<ISubmission>>;
    findOneById(id: string): Promise<ISubmission | null>;
    findOneByMcidSubmissionId(
        mcidSubmissionId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<ISubmission | null>;
    findOneByClientRef(
        clientRef: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<ISubmission | null>;
    findCursorByFormId(
        formId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<IIngestCursor | null>;
    upsertCursor(
        formId: string,
        cursor: string,
        lastError: string | null,
        tx?: IDatabaseTransactionClient,
    ): Promise<IIngestCursor>;
    create(
        dto: ISubmissionInsert,
        tx?: IDatabaseTransactionClient,
    ): Promise<ISubmission>;
    createAnswers(
        answers: IAnswerInsert[],
        tx?: IDatabaseTransactionClient,
    ): Promise<IAnswer[]>;
    demotePreviousSubmissions(
        formId: string,
        eventPersonId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<void>;
    tryAcquireAdvisoryLock(
        formId: string,
        tx: IDatabaseTransactionClient,
    ): Promise<boolean>;
    countUnlinkedByFormId(formId: string): Promise<number>;
    findLastErrorByFormId(formId: string): Promise<string | null>;
    findLastPulledAtByFormId(formId: string): Promise<Date | null>;
}
