import { Controller, Delete, Get, Post, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ApiSuccessResponse } from '@app/decorators/app.swagger.decorator';
import {
    Body,
    Param,
    Query,
} from '@common/request/decorators/request.decorator';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { DashboardEventPermissions } from '@modules/auth/constants/auth.constant';
import {
    RequireAnyPermission,
    RequirePermission,
} from '@modules/auth/decorators/auth.permission.decorator';
import { WorkflowCreateRequestSchema } from '@modules/workflow/dtos/request/workflow.create.request.dto';
import type { WorkflowCreateRequestDto } from '@modules/workflow/dtos/request/workflow.create.request.dto';
import { WorkflowGetRequestSchema } from '@modules/workflow/dtos/request/workflow.get.request.dto';
import type { WorkflowGetRequestDto } from '@modules/workflow/dtos/request/workflow.get.request.dto';
import { WorkflowHistoryRequestSchema } from '@modules/workflow/dtos/request/workflow.history.request.dto';
import type { WorkflowHistoryRequestDto } from '@modules/workflow/dtos/request/workflow.history.request.dto';
import { WorkflowListRequestSchema } from '@modules/workflow/dtos/request/workflow.list.request.dto';
import type { WorkflowListRequestDto } from '@modules/workflow/dtos/request/workflow.list.request.dto';
import { WorkflowSeedDefaultsRequestSchema } from '@modules/workflow/dtos/request/workflow.seed-defaults.request.dto';
import type { WorkflowSeedDefaultsRequestDto } from '@modules/workflow/dtos/request/workflow.seed-defaults.request.dto';
import { WorkflowStageCreateRequestSchema } from '@modules/workflow/dtos/request/workflow.stage.create.request.dto';
import type { WorkflowStageCreateRequestDto } from '@modules/workflow/dtos/request/workflow.stage.create.request.dto';
import { WorkflowStageGetRequestSchema } from '@modules/workflow/dtos/request/workflow.stage.get.request.dto';
import type { WorkflowStageGetRequestDto } from '@modules/workflow/dtos/request/workflow.stage.get.request.dto';
import { WorkflowStageReorderRequestSchema } from '@modules/workflow/dtos/request/workflow.stage.reorder.request.dto';
import type { WorkflowStageReorderRequestDto } from '@modules/workflow/dtos/request/workflow.stage.reorder.request.dto';
import { WorkflowStageUpdateRequestSchema } from '@modules/workflow/dtos/request/workflow.stage.update.request.dto';
import type { WorkflowStageUpdateRequestDto } from '@modules/workflow/dtos/request/workflow.stage.update.request.dto';
import { WorkflowUpdateRequestSchema } from '@modules/workflow/dtos/request/workflow.update.request.dto';
import type { WorkflowUpdateRequestDto } from '@modules/workflow/dtos/request/workflow.update.request.dto';
import { WorkflowSchema } from '@modules/workflow/dtos/workflow.dto';
import type { WorkflowDto } from '@modules/workflow/dtos/workflow.dto';
import { WorkflowStageSchema } from '@modules/workflow/dtos/workflow.stage.dto';
import type { WorkflowStageDto } from '@modules/workflow/dtos/workflow.stage.dto';
import { StageTransitionSchema } from '@modules/workflow/dtos/workflow.transition.dto';
import type { StageTransitionDto } from '@modules/workflow/dtos/workflow.transition.dto';
import { WorkflowHttpService } from '@modules/workflow/services/workflow.http.service';

@Controller({ version: '1', path: '/workflow' })
@ApiTags('Workflows')
export class WorkflowStaffController {
    constructor(private readonly workflowHttpService: WorkflowHttpService) {}

    @Get('/list')
    @ApiSuccessResponse(
        'List workflows of an event or defaults',
        WorkflowSchema,
        200,
        'list',
    )
    @RequireAnyPermission([...DashboardEventPermissions])
    async list(
        @Query({ schema: WorkflowListRequestSchema })
        query: WorkflowListRequestDto,
    ): Promise<IResponseReturn<WorkflowDto[]>> {
        return this.workflowHttpService.getListByStaff(query);
    }

    @Get('/get/:id')
    @ApiSuccessResponse('Get a workflow with stages by ID', WorkflowSchema, 200)
    @RequireAnyPermission([...DashboardEventPermissions])
    async get(
        @Param({ schema: WorkflowGetRequestSchema })
        params: WorkflowGetRequestDto,
    ): Promise<IResponseReturn<WorkflowDto>> {
        return this.workflowHttpService.getOneById(params);
    }

    @Post('/create')
    @ApiSuccessResponse('Create a workflow', WorkflowSchema, 201)
    @RequirePermission('events.create')
    async create(
        @Body({ schema: WorkflowCreateRequestSchema })
        body: WorkflowCreateRequestDto,
    ): Promise<IResponseReturn<WorkflowDto>> {
        return this.workflowHttpService.create(body);
    }

    @Post('/seed-defaults')
    @ApiSuccessResponse(
        'Copy the club default workflows into an event',
        WorkflowSchema,
        201,
        'list',
    )
    @RequirePermission('events.create')
    async seedDefaults(
        @Body({ schema: WorkflowSeedDefaultsRequestSchema })
        body: WorkflowSeedDefaultsRequestDto,
    ): Promise<IResponseReturn<WorkflowDto[]>> {
        return this.workflowHttpService.seedDefaults(body);
    }

    @Put('/update/:id')
    @ApiSuccessResponse('Update a workflow', WorkflowSchema, 200)
    @RequirePermission('events.create')
    async update(
        @Param({ schema: WorkflowGetRequestSchema })
        params: WorkflowGetRequestDto,
        @Body({ schema: WorkflowUpdateRequestSchema })
        body: WorkflowUpdateRequestDto,
    ): Promise<IResponseReturn<WorkflowDto>> {
        return this.workflowHttpService.update(params, body);
    }

    @Delete('/delete/:id')
    @ApiSuccessResponse('Delete a workflow', WorkflowSchema, 200)
    @RequirePermission('events.create')
    async delete(
        @Param({ schema: WorkflowGetRequestSchema })
        params: WorkflowGetRequestDto,
    ): Promise<IResponseReturn<WorkflowDto>> {
        return this.workflowHttpService.delete(params);
    }

    @Post('/stage/create')
    @ApiSuccessResponse(
        'Create a stage in a workflow',
        WorkflowStageSchema,
        201,
    )
    @RequirePermission('events.create')
    async createStage(
        @Body({ schema: WorkflowStageCreateRequestSchema })
        body: WorkflowStageCreateRequestDto,
    ): Promise<IResponseReturn<WorkflowStageDto>> {
        return this.workflowHttpService.createStage(body);
    }

    @Put('/stage/update/:stageId')
    @ApiSuccessResponse('Update a workflow stage', WorkflowStageSchema, 200)
    @RequirePermission('events.create')
    async updateStage(
        @Param({ schema: WorkflowStageGetRequestSchema })
        params: WorkflowStageGetRequestDto,
        @Body({ schema: WorkflowStageUpdateRequestSchema })
        body: WorkflowStageUpdateRequestDto,
    ): Promise<IResponseReturn<WorkflowStageDto>> {
        return this.workflowHttpService.updateStage(params, body);
    }

    @Put('/stage/reorder/:id')
    @ApiSuccessResponse(
        'Reorder stages of a workflow',
        WorkflowStageSchema,
        200,
        'list',
    )
    @RequirePermission('events.create')
    async reorderStages(
        @Param({ schema: WorkflowGetRequestSchema })
        params: WorkflowGetRequestDto,
        @Body({ schema: WorkflowStageReorderRequestSchema })
        body: WorkflowStageReorderRequestDto,
    ): Promise<IResponseReturn<WorkflowStageDto[]>> {
        return this.workflowHttpService.reorderStages(params, body);
    }

    @Delete('/stage/delete/:stageId')
    @ApiSuccessResponse('Delete a workflow stage', WorkflowStageSchema, 200)
    @RequirePermission('events.create')
    async deleteStage(
        @Param({ schema: WorkflowStageGetRequestSchema })
        params: WorkflowStageGetRequestDto,
    ): Promise<IResponseReturn<WorkflowStageDto>> {
        return this.workflowHttpService.deleteStage(params);
    }

    @Get('/history/:eventPersonId')
    @ApiSuccessResponse(
        'Get stage transition history of an event person',
        StageTransitionSchema,
        200,
        'list',
    )
    @RequireAnyPermission([...DashboardEventPermissions])
    async history(
        @Param({ schema: WorkflowHistoryRequestSchema })
        params: WorkflowHistoryRequestDto,
    ): Promise<IResponseReturn<StageTransitionDto[]>> {
        return this.workflowHttpService.getHistory(params);
    }
}
