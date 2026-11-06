import { Controller, Get, HttpStatus, Post, Put } from '@nestjs/common';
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
import { StaffSchema } from '@modules/staff/dtos/staff.dto';
import type { StaffDto } from '@modules/staff/dtos/staff.dto';
import { StaffCreateRequestSchema } from '@modules/staff/dtos/request/staff.create.request.dto';
import type { StaffCreateRequestDto } from '@modules/staff/dtos/request/staff.create.request.dto';
import { StaffGetRequestSchema } from '@modules/staff/dtos/request/staff.get.request.dto';
import type { StaffGetRequestDto } from '@modules/staff/dtos/request/staff.get.request.dto';
import { StaffStaffListRequestSchema } from '@modules/staff/dtos/request/staff.staff-list.request.dto';
import type { StaffStaffListRequestDto } from '@modules/staff/dtos/request/staff.staff-list.request.dto';
import { StaffUpdateRequestSchema } from '@modules/staff/dtos/request/staff.update.request.dto';
import type { StaffUpdateRequestDto } from '@modules/staff/dtos/request/staff.update.request.dto';
import { StaffHttpService } from '@modules/staff/services/staff.http.service';

@Controller({ version: '1', path: '/staff' })
@ApiTags('Staff')
export class StaffStaffController {
    constructor(private readonly staffHttpService: StaffHttpService) {}

    @Get('/list')
    @ApiSuccessResponse('List event staff', StaffSchema, 200, 'paginated')
    @RequireAnyPermission([...DashboardEventPermissions])
    async list(
        @Query({
            schema: StaffStaffListRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        query: StaffStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<StaffDto>> {
        return this.staffHttpService.getListOffsetByStaff(query);
    }

    @Get('/get/:id')
    @ApiSuccessResponse('Get event staff by ID', StaffSchema, 200)
    @RequireAnyPermission([...DashboardEventPermissions])
    async get(
        @Param({
            schema: StaffGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: StaffGetRequestDto,
    ): Promise<IResponseReturn<StaffDto>> {
        return this.staffHttpService.getOneById(params);
    }

    @Post('/create')
    @ApiSuccessResponse('Add a staff member to an event', StaffSchema, 201)
    @RequirePermission('events.create')
    async create(
        @Body({
            schema: StaffCreateRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        body: StaffCreateRequestDto,
    ): Promise<IResponseReturn<StaffDto>> {
        return this.staffHttpService.create(body);
    }

    @Put('/update/:id')
    @ApiSuccessResponse('Update an event staff member', StaffSchema, 200)
    @RequirePermission('events.create')
    async update(
        @Param({
            schema: StaffGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: StaffGetRequestDto,
        @Body({
            schema: StaffUpdateRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        body: StaffUpdateRequestDto,
    ): Promise<IResponseReturn<StaffDto>> {
        return this.staffHttpService.update(params, body);
    }

    @Post('/archive/:id')
    @ApiSuccessResponse('Archive an event staff member', StaffSchema, 201)
    @RequirePermission('events.create')
    async archive(
        @Param({
            schema: StaffGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: StaffGetRequestDto,
    ): Promise<IResponseReturn<StaffDto>> {
        return this.staffHttpService.archive(params);
    }
}
