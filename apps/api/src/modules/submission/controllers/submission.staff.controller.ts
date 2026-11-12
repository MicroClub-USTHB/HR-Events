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
import { RequirePermission } from '@modules/auth/decorators/auth.permission.decorator';
import { SubmissionSchema } from '@modules/submission/dtos/submission.dto';
import type { SubmissionDto } from '@modules/submission/dtos/submission.dto';
import { SubmissionCreateRequestSchema } from '@modules/submission/dtos/request/submission.create.request.dto';
import type { SubmissionCreateRequestDto } from '@modules/submission/dtos/request/submission.create.request.dto';
import { SubmissionGetRequestSchema } from '@modules/submission/dtos/request/submission.get.request.dto';
import type { SubmissionGetRequestDto } from '@modules/submission/dtos/request/submission.get.request.dto';
import { SubmissionStaffListRequestSchema } from '@modules/submission/dtos/request/submission.staff-list.request.dto';
import type { SubmissionStaffListRequestDto } from '@modules/submission/dtos/request/submission.staff-list.request.dto';
import { SubmissionStatusParamSchema } from '@modules/submission/dtos/request/submission.status.request.dto';
import type { SubmissionStatusParamDto } from '@modules/submission/dtos/request/submission.status.request.dto';
import { SubmissionStatusSchema } from '@modules/submission/dtos/submission.status.dto';
import type { SubmissionStatusDto } from '@modules/submission/dtos/submission.status.dto';
import { SubmissionHttpService } from '@modules/submission/services/submission.http.service';

@Controller({ version: '1', path: '/submission' })
@ApiTags('Submissions')
export class SubmissionStaffController {
    constructor(
        private readonly submissionHttpService: SubmissionHttpService,
    ) {}

    @Get('/list')
    @ApiSuccessResponse(
        'List event submissions',
        SubmissionSchema,
        200,
        'paginated',
    )
    @RequirePermission('events.responses.read')
    async list(
        @Query({ schema: SubmissionStaffListRequestSchema })
        query: SubmissionStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<SubmissionDto>> {
        return this.submissionHttpService.getListOffsetByStaff(query);
    }

    @Get('/get/:id')
    @ApiSuccessResponse('Get a submission by ID', SubmissionSchema, 200)
    @RequirePermission('events.responses.read')
    async get(
        @Param({ schema: SubmissionGetRequestSchema })
        params: SubmissionGetRequestDto,
    ): Promise<IResponseReturn<SubmissionDto>> {
        return this.submissionHttpService.getOneById(params);
    }

    @Post('/create')
    @ApiSuccessResponse('Create a submission', SubmissionSchema, 201)
    @RequirePermission('events.create')
    async create(
        @Body({ schema: SubmissionCreateRequestSchema })
        body: SubmissionCreateRequestDto,
    ): Promise<IResponseReturn<SubmissionDto>> {
        return this.submissionHttpService.create(body);
    }

    @Get('/status/:formId')
    @ApiSuccessResponse('Get form outbox status', SubmissionStatusSchema, 200)
    @RequirePermission('events.create')
    async getStatus(
        @Param({ schema: SubmissionStatusParamSchema })
        params: SubmissionStatusParamDto,
    ): Promise<IResponseReturn<SubmissionStatusDto>> {
        return this.submissionHttpService.getStatusByFormId(params);
    }
}
