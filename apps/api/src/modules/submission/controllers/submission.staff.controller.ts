import {
    Controller,
    Get,
    Post,
    UploadedFile,
    UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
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
import type { SubmissionCreateRequestDto } from '@modules/submission/dtos/request/submission.create.request.dto';
import { SubmissionCsvMaxBytes } from '@modules/submission/constants/submission.constant';
import { SubmissionCreateRequestSchema } from '@modules/submission/dtos/request/submission.create.request.dto';
import type { SubmissionGetRequestDto } from '@modules/submission/dtos/request/submission.get.request.dto';
import { SubmissionGetRequestSchema } from '@modules/submission/dtos/request/submission.get.request.dto';
import type {
    SubmissionImportCsvBodyDto,
    SubmissionImportCsvParamDto,
} from '@modules/submission/dtos/request/submission.import-csv.request.dto';
import {
    SubmissionImportCsvBodySchema,
    SubmissionImportCsvParamSchema,
} from '@modules/submission/dtos/request/submission.import-csv.request.dto';
import type { SubmissionPullParamDto } from '@modules/submission/dtos/request/submission.pull.request.dto';
import { SubmissionPullParamSchema } from '@modules/submission/dtos/request/submission.pull.request.dto';
import type { SubmissionStaffListRequestDto } from '@modules/submission/dtos/request/submission.staff-list.request.dto';
import { SubmissionStaffListRequestSchema } from '@modules/submission/dtos/request/submission.staff-list.request.dto';
import type { SubmissionStatusParamDto } from '@modules/submission/dtos/request/submission.status.request.dto';
import { SubmissionStatusParamSchema } from '@modules/submission/dtos/request/submission.status.request.dto';
import type { SubmissionDetailDto } from '@modules/submission/dtos/submission.detail.dto';
import { SubmissionDetailSchema } from '@modules/submission/dtos/submission.detail.dto';
import type { SubmissionDto } from '@modules/submission/dtos/submission.dto';
import { SubmissionSchema } from '@modules/submission/dtos/submission.dto';
import type { SubmissionListItemDto } from '@modules/submission/dtos/submission.list-item.dto';
import { SubmissionListItemSchema } from '@modules/submission/dtos/submission.list-item.dto';
import type { SubmissionPullResponseDto } from '@modules/submission/dtos/submission.pull-response.dto';
import { SubmissionPullResponseSchema } from '@modules/submission/dtos/submission.pull-response.dto';
import type { SubmissionStatusDto } from '@modules/submission/dtos/submission.status.dto';
import { SubmissionStatusSchema } from '@modules/submission/dtos/submission.status.dto';
import { SubmissionHttpService } from '@modules/submission/services/submission.http.service';

const uploadFileInterceptor = FileInterceptor('file', {
    limits: { fileSize: SubmissionCsvMaxBytes, files: 1 },
});

@Controller({ version: '1', path: '/submission' })
@ApiTags('Submissions')
export class SubmissionStaffController {
    constructor(
        private readonly submissionHttpService: SubmissionHttpService,
    ) {}

    @Get('/list')
    @ApiSuccessResponse(
        'List event submissions',
        SubmissionListItemSchema,
        200,
        'paginated',
    )
    @RequirePermission('events.responses.read')
    async list(
        @Query({ schema: SubmissionStaffListRequestSchema })
        query: SubmissionStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<SubmissionListItemDto>> {
        return this.submissionHttpService.getListOffsetByStaff(query);
    }

    @Get('/get/:id')
    @ApiSuccessResponse('Get a submission by ID', SubmissionDetailSchema, 200)
    @RequirePermission('events.responses.read')
    async get(
        @Param({ schema: SubmissionGetRequestSchema })
        params: SubmissionGetRequestDto,
    ): Promise<IResponseReturn<SubmissionDetailDto>> {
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

    @Post('/pull/:formId')
    @ApiSuccessResponse(
        'Pull submissions from MCID',
        SubmissionPullResponseSchema,
        200,
    )
    @RequirePermission('events.create')
    async pull(
        @Param({ schema: SubmissionPullParamSchema })
        params: SubmissionPullParamDto,
    ): Promise<IResponseReturn<SubmissionPullResponseDto>> {
        return this.submissionHttpService.pullSubmissions(params);
    }

    @Post('/import-csv/:formId')
    @UseInterceptors(uploadFileInterceptor)
    @ApiSuccessResponse(
        'Import submissions from CSV export',
        SubmissionPullResponseSchema,
        200,
    )
    @RequirePermission('events.create')
    async importCsv(
        @Param({ schema: SubmissionImportCsvParamSchema })
        params: SubmissionImportCsvParamDto,
        @UploadedFile()
        file?: { buffer?: Buffer },
        @Body({ schema: SubmissionImportCsvBodySchema })
        body?: SubmissionImportCsvBodyDto,
    ): Promise<IResponseReturn<SubmissionPullResponseDto>> {
        return this.submissionHttpService.importCsv(
            params,
            file?.buffer,
            body?.csv,
        );
    }
}
