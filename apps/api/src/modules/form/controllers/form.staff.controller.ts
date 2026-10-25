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
import { DashboardEventPermissions } from '@modules/auth/constants/auth.constant';
import {
    RequireAnyPermission,
    RequirePermission,
} from '@modules/auth/decorators/auth.permission.decorator';
import type { FormDto } from '@modules/form/dtos/form.dto';
import { FormCreateRequestSchema } from '@modules/form/dtos/request/form.create.request.dto';
import type { FormCreateRequestDto } from '@modules/form/dtos/request/form.create.request.dto';
import { FormGetRequestSchema } from '@modules/form/dtos/request/form.get.request.dto';
import type { FormGetRequestDto } from '@modules/form/dtos/request/form.get.request.dto';
import { FormStaffListRequestSchema } from '@modules/form/dtos/request/form.staff-list.request.dto';
import type { FormStaffListRequestDto } from '@modules/form/dtos/request/form.staff-list.request.dto';
import { FormHttpService } from '@modules/form/services/form.http.service';

@Controller({ version: '1', path: '/form' })
export class FormStaffController {
    constructor(private readonly formHttpService: FormHttpService) {}

    @Get('/list')
    @RequireAnyPermission([...DashboardEventPermissions])
    async list(
        @Query({ schema: FormStaffListRequestSchema })
        query: FormStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<FormDto>> {
        return this.formHttpService.getListOffsetByStaff(query);
    }

    @Get('/get/:id')
    @RequireAnyPermission([...DashboardEventPermissions])
    async get(
        @Param({ schema: FormGetRequestSchema }) params: FormGetRequestDto,
    ): Promise<IResponseReturn<FormDto>> {
        return this.formHttpService.getOneById(params);
    }

    @Post('/create')
    @RequirePermission('events.create')
    async create(
        @Body({ schema: FormCreateRequestSchema }) body: FormCreateRequestDto,
    ): Promise<IResponseReturn<FormDto>> {
        return this.formHttpService.create(body);
    }
}
