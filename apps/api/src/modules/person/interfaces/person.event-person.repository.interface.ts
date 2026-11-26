import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type {
    IEventPeopleSummary,
    IEventPerson,
    IEventPersonDetail,
    IEventPersonInsertData,
    IEventPersonListOptions,
    IEventPersonUpdateData,
} from '@modules/person/interfaces/person.event-person.interface';

export interface IEventPersonRepository {
    findWithPaginationOffsetByStaff(
        params: IPaginationOffsetParams,
        options: IEventPersonListOptions,
    ): Promise<IResponsePaginationReturn<IEventPersonDetail>>;
    findOneById(id: string): Promise<IEventPerson | null>;
    findOneByIdForUpdateInTx(
        tx: IDatabaseTransactionClient,
        id: string,
    ): Promise<IEventPerson | null>;
    findOneDetailById(id: string): Promise<IEventPersonDetail | null>;
    findOneByEventIdAndPersonId(
        eventId: string,
        personId: string,
    ): Promise<IEventPerson | null>;
    findAllByEventIdAndStageIds(
        eventId: string,
        stageIds: string[],
    ): Promise<IEventPersonDetail[]>;
    create(data: IEventPersonInsertData): Promise<IEventPerson>;
    createInTx(
        tx: IDatabaseTransactionClient,
        data: IEventPersonInsertData,
    ): Promise<IEventPerson>;
    updateById(
        id: string,
        data: IEventPersonUpdateData,
    ): Promise<IEventPerson | null>;
    updateByIdInTx(
        tx: IDatabaseTransactionClient,
        id: string,
        data: IEventPersonUpdateData,
    ): Promise<IEventPerson | null>;
    summarizeByEventId(eventId: string): Promise<IEventPeopleSummary>;
    countByWorkflowId(workflowId: string): Promise<number>;
    countByStageId(stageId: string): Promise<number>;
    findEventPersonIdsByFilter(options: {
        eventId: string;
        stageId?: string;
        teamId?: string;
        search?: string;
    }): Promise<string[]>;
    findDetailsByIds(ids: string[]): Promise<IEventPersonDetail[]>;
}
