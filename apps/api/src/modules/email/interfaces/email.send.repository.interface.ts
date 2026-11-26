import type { EmailSendStatus, EmailTemplateKind } from '@hr-event/contracts';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type {
    IEmailSend,
    IEmailSendInsertData,
    IEmailSendUpdateData,
} from '@modules/email/interfaces/email.send.interface';

export interface IEmailSendRepository {
    findWithPaginationOffsetByStaff(
        params: IPaginationOffsetParams,
        filters: {
            eventId: string;
            status?: EmailSendStatus;
            kind?: EmailTemplateKind;
        },
    ): Promise<IResponsePaginationReturn<IEmailSend>>;
    findAllByEventIdAndKinds(
        eventId: string,
        kinds: EmailTemplateKind[],
    ): Promise<IEmailSend[]>;
    findOneById(id: string): Promise<IEmailSend | null>;
    createManyInTx(
        tx: IDatabaseTransactionClient,
        data: IEmailSendInsertData[],
    ): Promise<IEmailSend[]>;
    claimDueForSendInTx(
        tx: IDatabaseTransactionClient,
        batchSize: number,
        now: Date,
        lockedUntil: Date,
    ): Promise<IEmailSend[]>;
    updateById(
        id: string,
        data: IEmailSendUpdateData,
    ): Promise<IEmailSend | null>;
    updateByIdInTx(
        tx: IDatabaseTransactionClient,
        id: string,
        data: IEmailSendUpdateData,
    ): Promise<IEmailSend | null>;
    resetFailedByEventIdAndKind(
        eventId: string,
        kind: EmailTemplateKind,
        resetAt: Date,
    ): Promise<IEmailSend[]>;
}
