import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { SubmissionCreateRequestDto } from '@modules/submission/dtos/request/submission.create.request.dto';
import type { ISubmission } from '@modules/submission/interfaces/submission.interface';

export interface ISubmissionRepository {
    findWithPaginationOffsetByStaff(
        params: IPaginationOffsetParams,
    ): Promise<IResponsePaginationReturn<ISubmission>>;
    findOneById(id: string): Promise<ISubmission | null>;
    create(dto: SubmissionCreateRequestDto): Promise<ISubmission>;
}
