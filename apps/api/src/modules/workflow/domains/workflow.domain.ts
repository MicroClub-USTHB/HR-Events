import { Injectable } from '@nestjs/common';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { WorkflowCreateRequestDto } from '@modules/workflow/dtos/request/workflow.create.request.dto';
import { WorkflowNotFoundException } from '@modules/workflow/exceptions/workflow.not-found.exception';
import type { IWorkflow } from '@modules/workflow/interfaces/workflow.interface';
import { WorkflowRepository } from '@modules/workflow/repositories/workflow.repository';

@Injectable()
export class WorkflowDomain {
    constructor(private readonly workflowRepository: WorkflowRepository) {}

    async getListOffsetByStaff(
        params: IPaginationOffsetParams,
    ): Promise<IResponsePaginationReturn<IWorkflow>> {
        return this.workflowRepository.findWithPaginationOffsetByStaff(params);
    }

    async getOneById(id: string): Promise<IWorkflow> {
        const workflow = await this.workflowRepository.findOneById(id);
        if (!workflow) {
            throw new WorkflowNotFoundException();
        }

        return workflow;
    }

    async create(dto: WorkflowCreateRequestDto): Promise<IWorkflow> {
        return this.workflowRepository.create(dto);
    }
}
