import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { EnumFormPurpose } from '@modules/form/enums/form.purpose.enum';
import type { EnumFormStatus } from '@modules/form/enums/form.status.enum';
import type {
    IForm,
    IFormInsert,
} from '@modules/form/interfaces/form.interface';

export interface IFormListFilter {
    eventId: string;
    purpose?: EnumFormPurpose;
    status?: EnumFormStatus;
}

export interface IFormRepository {
    findWithPaginationOffsetByStaff(
        params: IPaginationOffsetParams,
        filter: IFormListFilter,
    ): Promise<IResponsePaginationReturn<IForm>>;
    findFormsWithLinkedWebhooks(): Promise<IForm[]>;
    findOneById(id: string): Promise<IForm | null>;
    findOneBySlug(slug: string): Promise<IForm | null>;
    create(data: IFormInsert): Promise<IForm>;
    createInTx(
        tx: IDatabaseTransactionClient,
        data: IFormInsert,
    ): Promise<IForm>;
    updateById(id: string, data: Partial<IFormInsert>): Promise<IForm | null>;
    updateByIdInTx(
        tx: IDatabaseTransactionClient,
        id: string,
        data: Partial<IFormInsert>,
    ): Promise<IForm | null>;
}
