import { Controller, Get, Post } from '@nestjs/common';
import {
    Body,
    Param,
    Query,
} from '@common/request/decorators/request.decorator';
import type {
    IResponsePaginationReturn,
    IResponseReturn,
} from '@common/response/interfaces/response.interface';
import { DashboardEventPermissions } from '@modules/auth/constants/auth.constant';
import {
    RequireAnyPermission,
    RequirePermission,
} from '@modules/auth/decorators/auth.permission.decorator';
import type { WorkflowDto } from '@modules/workflow/dtos/workflow.dto';
import { WorkflowCreateRequestSchema } from '@modules/workflow/dtos/request/workflow.create.request.dto';
import type { WorkflowCreateRequestDto } from '@modules/workflow/dtos/request/workflow.create.request.dto';
import { WorkflowGetRequestSchema } from '@modules/workflow/dtos/request/workflow.get.request.dto';
import type { WorkflowGetRequestDto } from '@modules/workflow/dtos/request/workflow.get.request.dto';
import { WorkflowStaffListRequestSchema } from '@modules/workflow/dtos/request/workflow.staff-list.request.dto';
import type { WorkflowStaffListRequestDto } from '@modules/workflow/dtos/request/workflow.staff-list.request.dto';
import { WorkflowHttpService } from '@modules/workflow/services/workflow.http.service';

@Controller({ version: '1', path: '/workflow' })
export class WorkflowStaffController {
    constructor(private readonly workflowHttpService: WorkflowHttpService) {}

    @Get('/list')
    @RequireAnyPermission([...DashboardEventPermissions])
    async list(
        @Query({ schema: WorkflowStaffListRequestSchema })
        query: WorkflowStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<WorkflowDto>> {
        return this.workflowHttpService.getListOffsetByStaff(query);
    }

    @Get('/get/:id')
    @RequireAnyPermission([...DashboardEventPermissions])
    async get(
        @Param({ schema: WorkflowGetRequestSchema })
        params: WorkflowGetRequestDto,
    ): Promise<IResponseReturn<WorkflowDto>> {
        return this.workflowHttpService.getOneById(params);
    }

    @Post('/create')
    @RequirePermission('events.create')
    async create(
        @Body({ schema: WorkflowCreateRequestSchema })
        body: WorkflowCreateRequestDto,
    ): Promise<IResponseReturn<WorkflowDto>> {
        return this.workflowHttpService.create(body);
    }
}
