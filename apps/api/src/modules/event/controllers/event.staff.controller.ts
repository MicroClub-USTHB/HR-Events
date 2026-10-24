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
import type { EventDto } from '@modules/event/dtos/event.dto';
import { EventCreateRequestSchema } from '@modules/event/dtos/request/event.create.request.dto';
import type { EventCreateRequestDto } from '@modules/event/dtos/request/event.create.request.dto';
import { EventGetRequestSchema } from '@modules/event/dtos/request/event.get.request.dto';
import type { EventGetRequestDto } from '@modules/event/dtos/request/event.get.request.dto';
import { EventStaffListRequestSchema } from '@modules/event/dtos/request/event.staff-list.request.dto';
import type { EventStaffListRequestDto } from '@modules/event/dtos/request/event.staff-list.request.dto';
import { EventHttpService } from '@modules/event/services/event.http.service';

@Controller({ version: '1', path: '/event' })
export class EventStaffController {
    constructor(private readonly eventHttpService: EventHttpService) {}

    @Get('/list')
    async list(
        @Query({ schema: EventStaffListRequestSchema })
        query: EventStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<EventDto>> {
        return this.eventHttpService.getListOffsetByStaff(query);
    }

    @Get('/get/:id')
    async get(
        @Param({ schema: EventGetRequestSchema }) params: EventGetRequestDto,
    ): Promise<IResponseReturn<EventDto>> {
        return this.eventHttpService.getOneById(params);
    }

    @Post('/create')
    async create(
        @Body({ schema: EventCreateRequestSchema }) body: EventCreateRequestDto,
    ): Promise<IResponseReturn<EventDto>> {
        return this.eventHttpService.create(body);
    }
}
