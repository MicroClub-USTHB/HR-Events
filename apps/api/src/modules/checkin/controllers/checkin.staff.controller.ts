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
import {
    RequireAnyPermission,
    RequirePermission,
} from '@modules/auth/decorators/auth.permission.decorator';
import { CheckinSchema } from '@modules/checkin/dtos/checkin.dto';
import type { CheckinDto } from '@modules/checkin/dtos/checkin.dto';
import { CheckinCreateRequestSchema } from '@modules/checkin/dtos/request/checkin.create.request.dto';
import type { CheckinCreateRequestDto } from '@modules/checkin/dtos/request/checkin.create.request.dto';
import { CheckinGetRequestSchema } from '@modules/checkin/dtos/request/checkin.get.request.dto';
import type { CheckinGetRequestDto } from '@modules/checkin/dtos/request/checkin.get.request.dto';
import { CheckinStaffListRequestSchema } from '@modules/checkin/dtos/request/checkin.staff-list.request.dto';
import type { CheckinStaffListRequestDto } from '@modules/checkin/dtos/request/checkin.staff-list.request.dto';
import { CheckinHttpService } from '@modules/checkin/services/checkin.http.service';

@Controller({ version: '1', path: '/checkin' })
@ApiTags('Check-in')
export class CheckinStaffController {
    constructor(private readonly checkinHttpService: CheckinHttpService) {}

    @Get('/list')
    @ApiSuccessResponse(
        'List check-in records',
        CheckinSchema,
        200,
        'paginated',
    )
    @RequireAnyPermission(['events.checkin', 'events.create'])
    async list(
        @Query({ schema: CheckinStaffListRequestSchema })
        query: CheckinStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<CheckinDto>> {
        return this.checkinHttpService.getListOffsetByStaff(query);
    }

    @Get('/get/:id')
    @ApiSuccessResponse('Get a check-in record by ID', CheckinSchema, 200)
    @RequireAnyPermission(['events.checkin', 'events.create'])
    async get(
        @Param({ schema: CheckinGetRequestSchema })
        params: CheckinGetRequestDto,
    ): Promise<IResponseReturn<CheckinDto>> {
        return this.checkinHttpService.getOneById(params);
    }

    @Post('/create')
    @ApiSuccessResponse('Check in an event person', CheckinSchema, 201)
    @RequirePermission('events.checkin')
    async create(
        @Body({ schema: CheckinCreateRequestSchema })
        body: CheckinCreateRequestDto,
    ): Promise<IResponseReturn<CheckinDto>> {
        return this.checkinHttpService.create(body);
    }
}
