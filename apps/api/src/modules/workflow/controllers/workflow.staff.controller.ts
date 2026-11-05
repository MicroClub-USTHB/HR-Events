import { Controller, Get, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ApiSuccessResponse } from '@app/decorators/app.swagger.decorator';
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
import { WorkflowSchema } from '@modules/workflow/dtos/workflow.dto';
import type { WorkflowDto } from '@modules/workflow/dtos/workflow.dto';
import { WorkflowCreateRequestSchema } from '@modules/workflow/dtos/request/workflow.create.request.dto';
import type { WorkflowCreateRequestDto } from '@modules/workflow/dtos/request/workflow.create.request.dto';
import { WorkflowGetRequestSchema } from '@modules/workflow/dtos/request/workflow.get.request.dto';
import type { WorkflowGetRequestDto } from '@modules/workflow/dtos/request/workflow.get.request.dto';
import { WorkflowStaffListRequestSchema } from '@modules/workflow/dtos/request/workflow.staff-list.request.dto';
import type { WorkflowStaffListRequestDto } from '@modules/workflow/dtos/request/workflow.staff-list.request.dto';
import { WorkflowHttpService } from '@modules/workflow/services/workflow.http.service';

@Controller({ version: '1', path: '/workflow' })
@ApiTags('Workflows')
export class WorkflowStaffController {
    constructor(private readonly workflowHttpService: WorkflowHttpService) {}

    @Get('/list')
    @ApiSuccessResponse(
        'List event workflows',
        WorkflowSchema,
        200,
        'paginated',
    )
    @RequireAnyPermission([...DashboardEventPermissions])
    async list(
        @Query({ schema: WorkflowStaffListRequestSchema })
        query: WorkflowStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<WorkflowDto>> {
        return this.workflowHttpService.getListOffsetByStaff(query);
    }

    @Get('/get/:id')
    @ApiSuccessResponse('Get a workflow by ID', WorkflowSchema, 200)
    @RequireAnyPermission([...DashboardEventPermissions])
    async get(
        @Param({ schema: WorkflowGetRequestSchema })
        params: WorkflowGetRequestDto,
    ): Promise<IResponseReturn<WorkflowDto>> {
        return this.workflowHttpService.getOneById(params);
    }

    @Post('/create')
    @ApiSuccessResponse('Create an event workflow', WorkflowSchema, 201)
    @RequirePermission('events.create')
    async create(
        @Body({ schema: WorkflowCreateRequestSchema })
        body: WorkflowCreateRequestDto,
    ): Promise<IResponseReturn<WorkflowDto>> {
        return this.workflowHttpService.create(body);
    }
}
