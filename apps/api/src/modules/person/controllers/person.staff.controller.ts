import { Controller, Get, HttpStatus, Post, Put } from '@nestjs/common';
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
import type { PersonTypeDto } from '@modules/person/dtos/person.type.dto';
import { PersonTypeCreateRequestSchema } from '@modules/person/dtos/request/person.type.create.request.dto';
import type { PersonTypeCreateRequestDto } from '@modules/person/dtos/request/person.type.create.request.dto';
import { PersonTypeGetRequestSchema } from '@modules/person/dtos/request/person.type.get.request.dto';
import type { PersonTypeGetRequestDto } from '@modules/person/dtos/request/person.type.get.request.dto';
import { PersonTypeStaffListRequestSchema } from '@modules/person/dtos/request/person.type.staff-list.request.dto';
import type { PersonTypeStaffListRequestDto } from '@modules/person/dtos/request/person.type.staff-list.request.dto';
import { PersonTypeUpdateRequestSchema } from '@modules/person/dtos/request/person.type.update.request.dto';
import type { PersonTypeUpdateRequestDto } from '@modules/person/dtos/request/person.type.update.request.dto';
import { PersonTypeHttpService } from '@modules/person/services/person.type.http.service';

@Controller({ version: '1', path: '/person-type' })
export class PersonStaffController {
    constructor(
        private readonly personTypeHttpService: PersonTypeHttpService,
    ) {}

    @Get('/list')
    @RequireAnyPermission([...DashboardEventPermissions])
    async list(
        @Query({
            schema: PersonTypeStaffListRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        query: PersonTypeStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<PersonTypeDto>> {
        return this.personTypeHttpService.getListOffsetByStaff(query);
    }

    @Get('/get/:id')
    @RequireAnyPermission([...DashboardEventPermissions])
    async get(
        @Param({
            schema: PersonTypeGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: PersonTypeGetRequestDto,
    ): Promise<IResponseReturn<PersonTypeDto>> {
        return this.personTypeHttpService.getOneById(params);
    }

    @Post('/create')
    @RequirePermission('events.create')
    async create(
        @Body({
            schema: PersonTypeCreateRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        body: PersonTypeCreateRequestDto,
    ): Promise<IResponseReturn<PersonTypeDto>> {
        return this.personTypeHttpService.create(body);
    }

    @Put('/update/:id')
    @RequirePermission('events.create')
    async update(
        @Param({
            schema: PersonTypeGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: PersonTypeGetRequestDto,
        @Body({
            schema: PersonTypeUpdateRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        body: PersonTypeUpdateRequestDto,
    ): Promise<IResponseReturn<PersonTypeDto>> {
        return this.personTypeHttpService.update(params, body);
    }

    @Post('/archive/:id')
    @RequirePermission('events.create')
    async archive(
        @Param({
            schema: PersonTypeGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: PersonTypeGetRequestDto,
    ): Promise<IResponseReturn<PersonTypeDto>> {
        return this.personTypeHttpService.archive(params);
    }
}
