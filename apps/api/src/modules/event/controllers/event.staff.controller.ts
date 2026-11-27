import { Controller, Get, Post, Put } from '@nestjs/common';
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
    CurrentDiscordId,
    RequireAnyPermission,
    RequirePermission,
} from '@modules/auth/decorators/auth.permission.decorator';
import { EventSchema } from '@modules/event/dtos/event.dto';
import type { EventDto } from '@modules/event/dtos/event.dto';
import { EventCreateRequestSchema } from '@modules/event/dtos/request/event.create.request.dto';
import type { EventCreateRequestDto } from '@modules/event/dtos/request/event.create.request.dto';
import { EventGetRequestSchema } from '@modules/event/dtos/request/event.get.request.dto';
import type { EventGetRequestDto } from '@modules/event/dtos/request/event.get.request.dto';
import { EventStaffListRequestSchema } from '@modules/event/dtos/request/event.staff-list.request.dto';
import type { EventStaffListRequestDto } from '@modules/event/dtos/request/event.staff-list.request.dto';
import { EventUpdateRequestSchema } from '@modules/event/dtos/request/event.update.request.dto';
import type { EventUpdateRequestDto } from '@modules/event/dtos/request/event.update.request.dto';
import { EventHttpService } from '@modules/event/services/event.http.service';

@Controller({ version: '1', path: '/event' })
@ApiTags('Events')
export class EventStaffController {
    constructor(private readonly eventHttpService: EventHttpService) {}

    @Get('/list')
    @ApiSuccessResponse('List events', EventSchema, 200, 'paginated')
    @RequireAnyPermission([...DashboardEventPermissions])
    async list(
        @Query({ schema: EventStaffListRequestSchema })
        query: EventStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<EventDto>> {
        return this.eventHttpService.getListOffsetByStaff(query);
    }

    @Get('/get/:id')
    @ApiSuccessResponse('Get an event by ID', EventSchema, 200)
    @RequireAnyPermission([...DashboardEventPermissions])
    async get(
        @Param({ schema: EventGetRequestSchema }) params: EventGetRequestDto,
    ): Promise<IResponseReturn<EventDto>> {
        return this.eventHttpService.getOneById(params);
    }

    @Post('/create')
    @ApiSuccessResponse('Create an event', EventSchema, 201)
    @RequirePermission('events.create')
    async create(
        @Body({ schema: EventCreateRequestSchema }) body: EventCreateRequestDto,
        @CurrentDiscordId() discordId: string,
    ): Promise<IResponseReturn<EventDto>> {
        return this.eventHttpService.create(body, discordId);
    }

    @Put('/update/:id')
    @ApiSuccessResponse('Update an event', EventSchema, 200)
    @RequirePermission('events.create')
    async update(
        @Param({ schema: EventGetRequestSchema }) params: EventGetRequestDto,
        @Body({ schema: EventUpdateRequestSchema }) body: EventUpdateRequestDto,
    ): Promise<IResponseReturn<EventDto>> {
        return this.eventHttpService.update(params, body);
    }

    @Post('/archive/:id')
    @ApiSuccessResponse('Archive an event', EventSchema, 201)
    @RequirePermission('events.create')
    async archive(
        @Param({ schema: EventGetRequestSchema }) params: EventGetRequestDto,
    ): Promise<IResponseReturn<EventDto>> {
        return this.eventHttpService.archive(params);
    }
}
