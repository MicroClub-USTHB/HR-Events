import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type {
    IStaff,
    IStaffInsertData,
    IStaffUpdateData,
} from '@modules/staff/interfaces/staff.interface';

export interface IStaffListOptions {
    eventId: string;
    department?: string;
    search?: string;
}

export interface IStaffRepository {
    findWithPaginationOffsetByStaff(
        params: IPaginationOffsetParams,
        options: IStaffListOptions,
    ): Promise<IResponsePaginationReturn<IStaff>>;
    findOneById(id: string): Promise<IStaff | null>;
    create(data: IStaffInsertData): Promise<IStaff>;
    updateById(id: string, data: IStaffUpdateData): Promise<IStaff | null>;
    archiveById(id: string): Promise<IStaff | null>;
}
