import { Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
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
    CurrentDiscordId,
    RequireAnyPermission,
    RequirePermission,
} from '@modules/auth/decorators/auth.permission.decorator';
import { CheckinAttendanceSchema } from '@modules/checkin/dtos/checkin.attendance.dto';
import type { CheckinAttendanceDto } from '@modules/checkin/dtos/checkin.attendance.dto';
import { CheckinCodeSchema } from '@modules/checkin/dtos/checkin.code.dto';
import type { CheckinCodeDto } from '@modules/checkin/dtos/checkin.code.dto';
import { CheckinReissueSchema } from '@modules/checkin/dtos/checkin.reissue.dto';
import type { CheckinReissueDto } from '@modules/checkin/dtos/checkin.reissue.dto';
import { CheckinScanSchema } from '@modules/checkin/dtos/checkin.scan.dto';
import type { CheckinScanDto } from '@modules/checkin/dtos/checkin.scan.dto';
import { CheckinCodeRequestSchema } from '@modules/checkin/dtos/request/checkin.code.request.dto';
import type { CheckinCodeRequestDto } from '@modules/checkin/dtos/request/checkin.code.request.dto';
import { CheckinReissueRequestSchema } from '@modules/checkin/dtos/request/checkin.reissue.request.dto';
import type { CheckinReissueRequestDto } from '@modules/checkin/dtos/request/checkin.reissue.request.dto';
import { CheckinScanRequestSchema } from '@modules/checkin/dtos/request/checkin.scan.request.dto';
import type { CheckinScanRequestDto } from '@modules/checkin/dtos/request/checkin.scan.request.dto';
import { CheckinStaffListRequestSchema } from '@modules/checkin/dtos/request/checkin.staff-list.request.dto';
import type { CheckinStaffListRequestDto } from '@modules/checkin/dtos/request/checkin.staff-list.request.dto';
import { CheckinHttpService } from '@modules/checkin/services/checkin.http.service';

@Controller({ version: '1', path: '/checkin' })
@ApiTags('Check-in')
export class CheckinStaffController {
    constructor(private readonly checkinHttpService: CheckinHttpService) {}

    @Post('/scan')
    @HttpCode(HttpStatus.OK)
    @ApiSuccessResponse(
        'Scan a QR token and record the arrival',
        CheckinScanSchema,
        200,
    )
    @RequirePermission('events.checkin')
    async scan(
        @CurrentDiscordId() scannerId: string,
        @Body({ schema: CheckinScanRequestSchema })
        body: CheckinScanRequestDto,
    ): Promise<IResponseReturn<CheckinScanDto>> {
        return this.checkinHttpService.scan(body, scannerId);
    }

    @Get('/list')
    @ApiSuccessResponse(
        'List the attendance of an event',
        CheckinAttendanceSchema,
        200,
        'paginated',
    )
    @RequireAnyPermission(['events.checkin', 'events.create'])
    async list(
        @Query({ schema: CheckinStaffListRequestSchema })
        query: CheckinStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<CheckinAttendanceDto>> {
        return this.checkinHttpService.getListOffsetByStaff(query);
    }

    @Post('/reissue/:eventPersonId')
    @ApiSuccessResponse(
        'Reissue the QR token of an event person',
        CheckinReissueSchema,
        201,
    )
    @RequirePermission('events.create')
    async reissue(
        @Param({ schema: CheckinReissueRequestSchema })
        params: CheckinReissueRequestDto,
    ): Promise<IResponseReturn<CheckinReissueDto>> {
        return this.checkinHttpService.reissue(params);
    }

    // Same permission as a reissue: whoever sees a code can check that person in.
    @Get('/code/:eventPersonId')
    @ApiSuccessResponse(
        'Read the active QR code of an event person',
        CheckinCodeSchema,
        200,
    )
    @RequirePermission('events.create')
    async getCode(
        @Param({ schema: CheckinCodeRequestSchema })
        params: CheckinCodeRequestDto,
    ): Promise<IResponseReturn<CheckinCodeDto>> {
        return this.checkinHttpService.getCode(params);
    }
}
