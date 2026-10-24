import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { WorkflowCreateRequestDto } from '@modules/workflow/dtos/request/workflow.create.request.dto';
import type { IWorkflow } from '@modules/workflow/interfaces/workflow.interface';

export interface IWorkflowRepository {
    findWithPaginationOffsetByStaff(
        params: IPaginationOffsetParams,
    ): Promise<IResponsePaginationReturn<IWorkflow>>;
    findOneById(id: string): Promise<IWorkflow | null>;
    create(dto: WorkflowCreateRequestDto): Promise<IWorkflow>;
}
