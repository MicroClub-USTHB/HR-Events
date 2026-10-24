import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { EmailCreateRequestDto } from '@modules/email/dtos/request/email.create.request.dto';
import type { IEmail } from '@modules/email/interfaces/email.interface';

export interface IEmailRepository {
    findWithPaginationOffsetByStaff(
        params: IPaginationOffsetParams,
    ): Promise<IResponsePaginationReturn<IEmail>>;
    findOneById(id: string): Promise<IEmail | null>;
    create(dto: EmailCreateRequestDto): Promise<IEmail>;
}
