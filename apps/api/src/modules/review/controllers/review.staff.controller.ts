import { Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ApiSuccessResponse } from '@app/decorators/app.swagger.decorator';
import { Body, Query } from '@common/request/decorators/request.decorator';
import type {
    IResponsePaginationReturn,
    IResponseReturn,
} from '@common/response/interfaces/response.interface';
import {
    CurrentDiscordId,
    RequireAnyPermission,
    RequirePermission,
} from '@modules/auth/decorators/auth.permission.decorator';
import {
    ReviewBulkResultSchema,
    ReviewDecideResponseSchema,
    ReviewReopenResultSchema,
    ReviewSchema,
} from '@modules/review/dtos/review.dto';
import type {
    ReviewBulkResultDto,
    ReviewDecideResponseDto,
    ReviewDto,
    ReviewReopenResultDto,
} from '@modules/review/dtos/review.dto';
import { ReviewAddDirectlyRequestSchema } from '@modules/review/dtos/request/review.add-directly.request.dto';
import type { ReviewAddDirectlyRequestDto } from '@modules/review/dtos/request/review.add-directly.request.dto';
import { ReviewDecideBulkRequestSchema } from '@modules/review/dtos/request/review.decide-bulk.request.dto';
import type { ReviewDecideBulkRequestDto } from '@modules/review/dtos/request/review.decide-bulk.request.dto';
import { ReviewDecideRequestSchema } from '@modules/review/dtos/request/review.decide.request.dto';
import type { ReviewDecideRequestDto } from '@modules/review/dtos/request/review.decide.request.dto';
import { ReviewReopenRequestSchema } from '@modules/review/dtos/request/review.reopen.request.dto';
import type { ReviewReopenRequestDto } from '@modules/review/dtos/request/review.reopen.request.dto';
import { ReviewStaffListRequestSchema } from '@modules/review/dtos/request/review.staff-list.request.dto';
import type { ReviewStaffListRequestDto } from '@modules/review/dtos/request/review.staff-list.request.dto';
import { ReviewHttpService } from '@modules/review/services/review.http.service';

@Controller({ version: '1', path: '/review' })
@ApiTags('Reviews')
export class ReviewStaffController {
    constructor(private readonly reviewHttpService: ReviewHttpService) {}

    @Post('/decide')
    @HttpCode(HttpStatus.OK)
    @ApiSuccessResponse(
        'Record one review decision and move the event person',
        ReviewDecideResponseSchema,
        200,
    )
    @RequirePermission('events.review')
    async decide(
        @CurrentDiscordId() actor: string,
        @Body({ schema: ReviewDecideRequestSchema })
        body: ReviewDecideRequestDto,
    ): Promise<IResponseReturn<ReviewDecideResponseDto>> {
        return this.reviewHttpService.decide(body, actor);
    }

    @Post('/decide-bulk')
    @HttpCode(HttpStatus.OK)
    @ApiSuccessResponse(
        'Record review decisions in bulk, one result per item',
        ReviewBulkResultSchema,
        200,
    )
    @RequirePermission('events.review')
    async decideBulk(
        @CurrentDiscordId() actor: string,
        @Body({ schema: ReviewDecideBulkRequestSchema })
        body: ReviewDecideBulkRequestDto,
    ): Promise<IResponseReturn<ReviewBulkResultDto>> {
        return this.reviewHttpService.decideBulk(body, actor);
    }

    @Post('/reopen')
    @HttpCode(HttpStatus.OK)
    @ApiSuccessResponse(
        'Send people back to review, one result per item',
        ReviewReopenResultSchema,
        200,
    )
    @RequirePermission('events.review')
    async reopen(
        @CurrentDiscordId() actor: string,
        @Body({ schema: ReviewReopenRequestSchema })
        body: ReviewReopenRequestDto,
    ): Promise<IResponseReturn<ReviewReopenResultDto>> {
        return this.reviewHttpService.reopen(body, actor);
    }

    @Post('/add-directly')
    @ApiSuccessResponse(
        'Add a person directly to a workflow with an accepted decision',
        ReviewDecideResponseSchema,
        201,
    )
    @RequirePermission('events.create')
    async addDirectly(
        @CurrentDiscordId() actor: string,
        @Body({ schema: ReviewAddDirectlyRequestSchema })
        body: ReviewAddDirectlyRequestDto,
    ): Promise<IResponseReturn<ReviewDecideResponseDto>> {
        return this.reviewHttpService.addDirectly(body, actor);
    }

    @Get('/list')
    @ApiSuccessResponse(
        'List the review decisions of an event',
        ReviewSchema,
        200,
        'paginated',
    )
    @RequireAnyPermission(['events.review', 'events.responses.read'])
    async list(
        @Query({ schema: ReviewStaffListRequestSchema })
        query: ReviewStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<ReviewDto>> {
        return this.reviewHttpService.getListOffsetByStaff(query);
    }
}
