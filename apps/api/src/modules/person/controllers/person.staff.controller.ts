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
import type { PersonDto } from '@modules/person/dtos/person.dto';
import { PersonCreateRequestSchema } from '@modules/person/dtos/request/person.create.request.dto';
import type { PersonCreateRequestDto } from '@modules/person/dtos/request/person.create.request.dto';
import { PersonGetRequestSchema } from '@modules/person/dtos/request/person.get.request.dto';
import type { PersonGetRequestDto } from '@modules/person/dtos/request/person.get.request.dto';
import { PersonStaffListRequestSchema } from '@modules/person/dtos/request/person.staff-list.request.dto';
import type { PersonStaffListRequestDto } from '@modules/person/dtos/request/person.staff-list.request.dto';
import { PersonHttpService } from '@modules/person/services/person.http.service';

@Controller({ version: '1', path: '/person' })
export class PersonStaffController {
    constructor(private readonly personHttpService: PersonHttpService) {}

    @Get('/list')
    @RequireAnyPermission([
        'events.create',
        'events.review',
        'events.responses.read',
    ])
    async list(
        @Query({ schema: PersonStaffListRequestSchema })
        query: PersonStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<PersonDto>> {
        return this.personHttpService.getListOffsetByStaff(query);
    }

    @Get('/get/:id')
    @RequireAnyPermission([
        'events.create',
        'events.review',
        'events.responses.read',
    ])
    async get(
        @Param({ schema: PersonGetRequestSchema }) params: PersonGetRequestDto,
    ): Promise<IResponseReturn<PersonDto>> {
        return this.personHttpService.getOneById(params);
    }

    @Post('/create')
    @RequirePermission('events.create')
    async create(
        @Body({ schema: PersonCreateRequestSchema })
        body: PersonCreateRequestDto,
    ): Promise<IResponseReturn<PersonDto>> {
        return this.personHttpService.create(body);
    }
}
