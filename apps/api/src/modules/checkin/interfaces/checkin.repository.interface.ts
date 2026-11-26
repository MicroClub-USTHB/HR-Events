import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type {
    IQRToken,
    IQRTokenInsertData,
} from '@modules/checkin/interfaces/checkin.interface';

export interface ICheckinRepository {
    findOneById(id: string): Promise<IQRToken | null>;
    findOneByToken(token: string): Promise<IQRToken | null>;
    findOneActiveByEventPersonId(
        eventPersonId: string,
    ): Promise<IQRToken | null>;
    findOneActiveByEventPersonIdForUpdateInTx(
        tx: IDatabaseTransactionClient,
        eventPersonId: string,
    ): Promise<IQRToken | null>;
    checkinInTx(
        tx: IDatabaseTransactionClient,
        id: string,
        checkedInBy: string,
    ): Promise<IQRToken | null>;
    issueInTx(
        tx: IDatabaseTransactionClient,
        data: IQRTokenInsertData,
    ): Promise<IQRToken>;
    revokeActiveInTx(
        tx: IDatabaseTransactionClient,
        eventPersonId: string,
    ): Promise<IQRToken | null>;
    findActiveWithPaginationOffsetByStaff(
        params: IPaginationOffsetParams,
        eventId: string,
    ): Promise<IResponsePaginationReturn<IQRToken>>;
}
