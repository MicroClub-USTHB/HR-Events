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
import {
    RequireAnyPermission,
    RequirePermission,
} from '@modules/auth/decorators/auth.permission.decorator';
import type { ReviewDto } from '@modules/review/dtos/review.dto';
import { ReviewCreateRequestSchema } from '@modules/review/dtos/request/review.create.request.dto';
import type { ReviewCreateRequestDto } from '@modules/review/dtos/request/review.create.request.dto';
import { ReviewGetRequestSchema } from '@modules/review/dtos/request/review.get.request.dto';
import type { ReviewGetRequestDto } from '@modules/review/dtos/request/review.get.request.dto';
import { ReviewStaffListRequestSchema } from '@modules/review/dtos/request/review.staff-list.request.dto';
import type { ReviewStaffListRequestDto } from '@modules/review/dtos/request/review.staff-list.request.dto';
import { ReviewHttpService } from '@modules/review/services/review.http.service';

@Controller({ version: '1', path: '/review' })
export class ReviewStaffController {
    constructor(private readonly reviewHttpService: ReviewHttpService) {}

    @Get('/list')
    @RequireAnyPermission(['events.review', 'events.responses.read'])
    async list(
        @Query({ schema: ReviewStaffListRequestSchema })
        query: ReviewStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<ReviewDto>> {
        return this.reviewHttpService.getListOffsetByStaff(query);
    }

    @Get('/get/:id')
    @RequireAnyPermission(['events.review', 'events.responses.read'])
    async get(
        @Param({ schema: ReviewGetRequestSchema }) params: ReviewGetRequestDto,
    ): Promise<IResponseReturn<ReviewDto>> {
        return this.reviewHttpService.getOneById(params);
    }

    @Post('/create')
    @RequirePermission('events.review')
    async create(
        @Body({ schema: ReviewCreateRequestSchema })
        body: ReviewCreateRequestDto,
    ): Promise<IResponseReturn<ReviewDto>> {
        return this.reviewHttpService.create(body);
    }
}
