import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { IPersonType } from '@modules/person/interfaces/person.type.interface';

export interface IPersonTypeRepository {
    findWithPaginationOffsetByStaff(
        params: IPaginationOffsetParams,
    ): Promise<IResponsePaginationReturn<IPersonType>>;
    findOneById(id: string): Promise<IPersonType | null>;
    findNextPosition(): Promise<number>;
    create(name: string, position: number): Promise<IPersonType>;
    updateNameById(id: string, name: string): Promise<IPersonType | null>;
    archiveById(id: string): Promise<IPersonType | null>;
}
