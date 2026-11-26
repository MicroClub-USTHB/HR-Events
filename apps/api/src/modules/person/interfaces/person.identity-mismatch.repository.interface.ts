import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type {
    IMismatchListOptions,
    IPersonIdentityMismatch,
    IPersonIdentityMismatchDetail,
    IRecordMismatchInput,
} from '@modules/person/interfaces/person.identity-mismatch.interface';

export interface IPersonIdentityMismatchRepository {
    record(data: IRecordMismatchInput): Promise<IPersonIdentityMismatch | null>;
    findWithPaginationOffsetByStaff(
        params: IPaginationOffsetParams,
        options: IMismatchListOptions,
    ): Promise<IResponsePaginationReturn<IPersonIdentityMismatchDetail>>;
    findOneById(id: string): Promise<IPersonIdentityMismatch | null>;
    resolveById(
        id: string,
        resolvedBy: string,
        dismissed: boolean,
    ): Promise<IPersonIdentityMismatch | null>;
}
