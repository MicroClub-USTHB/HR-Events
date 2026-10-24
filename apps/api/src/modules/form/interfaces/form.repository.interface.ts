import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { FormCreateRequestDto } from '@modules/form/dtos/request/form.create.request.dto';
import type { IForm } from '@modules/form/interfaces/form.interface';

export interface IFormRepository {
    findWithPaginationOffsetByStaff(
        params: IPaginationOffsetParams,
    ): Promise<IResponsePaginationReturn<IForm>>;
    findOneById(id: string): Promise<IForm | null>;
    create(dto: FormCreateRequestDto): Promise<IForm>;
}
