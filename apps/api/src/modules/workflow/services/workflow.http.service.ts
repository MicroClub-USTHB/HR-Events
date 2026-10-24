import { Injectable } from '@nestjs/common';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type {
    IResponsePaginationReturn,
    IResponseReturn,
} from '@common/response/interfaces/response.interface';
import { WorkflowDomain } from '@modules/workflow/domains/workflow.domain';
import type { WorkflowDto } from '@modules/workflow/dtos/workflow.dto';
import type { WorkflowCreateRequestDto } from '@modules/workflow/dtos/request/workflow.create.request.dto';
import type { WorkflowGetRequestDto } from '@modules/workflow/dtos/request/workflow.get.request.dto';
import type { WorkflowStaffListRequestDto } from '@modules/workflow/dtos/request/workflow.staff-list.request.dto';
import { WorkflowUtil } from '@modules/workflow/utils/workflow.util';

@Injectable()
export class WorkflowHttpService {
    constructor(
        private readonly workflowDomain: WorkflowDomain,
        private readonly workflowUtil: WorkflowUtil,
        private readonly paginationService: PaginationService,
    ) {}

    async getListOffsetByStaff(
        query: WorkflowStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<WorkflowDto>> {
        const params = this.paginationService.offset(query);
        const { data, ...others } =
            await this.workflowDomain.getListOffsetByStaff(params);
        const items = data.map(workflow => this.workflowUtil.mapDto(workflow));

        return { data: items, ...others };
    }

    async getOneById({
        id,
    }: WorkflowGetRequestDto): Promise<IResponseReturn<WorkflowDto>> {
        const workflow = await this.workflowDomain.getOneById(id);
        const data = this.workflowUtil.mapDto(workflow);

        return { data };
    }

    async create(
        dto: WorkflowCreateRequestDto,
    ): Promise<IResponseReturn<WorkflowDto>> {
        const workflow = await this.workflowDomain.create(dto);
        const data = this.workflowUtil.mapDto(workflow);

        return { data };
    }
}
