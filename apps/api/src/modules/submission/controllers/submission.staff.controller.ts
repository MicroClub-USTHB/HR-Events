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
import { RequirePermission } from '@modules/auth/decorators/auth.permission.decorator';
import type { SubmissionDto } from '@modules/submission/dtos/submission.dto';
import { SubmissionCreateRequestSchema } from '@modules/submission/dtos/request/submission.create.request.dto';
import type { SubmissionCreateRequestDto } from '@modules/submission/dtos/request/submission.create.request.dto';
import { SubmissionGetRequestSchema } from '@modules/submission/dtos/request/submission.get.request.dto';
import type { SubmissionGetRequestDto } from '@modules/submission/dtos/request/submission.get.request.dto';
import { SubmissionStaffListRequestSchema } from '@modules/submission/dtos/request/submission.staff-list.request.dto';
import type { SubmissionStaffListRequestDto } from '@modules/submission/dtos/request/submission.staff-list.request.dto';
import { SubmissionHttpService } from '@modules/submission/services/submission.http.service';

@Controller({ version: '1', path: '/submission' })
export class SubmissionStaffController {
    constructor(
        private readonly submissionHttpService: SubmissionHttpService,
    ) {}

    @Get('/list')
    @RequirePermission('events.responses.read')
    async list(
        @Query({ schema: SubmissionStaffListRequestSchema })
        query: SubmissionStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<SubmissionDto>> {
        return this.submissionHttpService.getListOffsetByStaff(query);
    }

    @Get('/get/:id')
    @RequirePermission('events.responses.read')
    async get(
        @Param({ schema: SubmissionGetRequestSchema })
        params: SubmissionGetRequestDto,
    ): Promise<IResponseReturn<SubmissionDto>> {
        return this.submissionHttpService.getOneById(params);
    }

    @Post('/create')
    @RequirePermission('events.create')
    async create(
        @Body({ schema: SubmissionCreateRequestSchema })
        body: SubmissionCreateRequestDto,
    ): Promise<IResponseReturn<SubmissionDto>> {
        return this.submissionHttpService.create(body);
    }
}
