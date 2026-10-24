import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { PersonCreateRequestDto } from '@modules/person/dtos/request/person.create.request.dto';
import type { IPerson } from '@modules/person/interfaces/person.interface';

export interface IPersonRepository {
    findWithPaginationOffsetByStaff(
        params: IPaginationOffsetParams,
    ): Promise<IResponsePaginationReturn<IPerson>>;
    findOneById(id: string): Promise<IPerson | null>;
    create(dto: PersonCreateRequestDto): Promise<IPerson>;
}
