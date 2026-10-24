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
import type { DiscordDto } from '@modules/discord/dtos/discord.dto';
import { DiscordCreateRequestSchema } from '@modules/discord/dtos/request/discord.create.request.dto';
import type { DiscordCreateRequestDto } from '@modules/discord/dtos/request/discord.create.request.dto';
import { DiscordGetRequestSchema } from '@modules/discord/dtos/request/discord.get.request.dto';
import type { DiscordGetRequestDto } from '@modules/discord/dtos/request/discord.get.request.dto';
import { DiscordStaffListRequestSchema } from '@modules/discord/dtos/request/discord.staff-list.request.dto';
import type { DiscordStaffListRequestDto } from '@modules/discord/dtos/request/discord.staff-list.request.dto';
import { DiscordHttpService } from '@modules/discord/services/discord.http.service';

@Controller({ version: '1', path: '/discord' })
export class DiscordStaffController {
    constructor(private readonly discordHttpService: DiscordHttpService) {}

    @Get('/list')
    @RequireAnyPermission([...DashboardEventPermissions])
    async list(
        @Query({ schema: DiscordStaffListRequestSchema })
        query: DiscordStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<DiscordDto>> {
        return this.discordHttpService.getListOffsetByStaff(query);
    }

    @Get('/get/:id')
    @RequireAnyPermission([...DashboardEventPermissions])
    async get(
        @Param({ schema: DiscordGetRequestSchema })
        params: DiscordGetRequestDto,
    ): Promise<IResponseReturn<DiscordDto>> {
        return this.discordHttpService.getOneById(params);
    }

    @Post('/create')
    @RequirePermission('events.create')
    async create(
        @Body({ schema: DiscordCreateRequestSchema })
        body: DiscordCreateRequestDto,
    ): Promise<IResponseReturn<DiscordDto>> {
        return this.discordHttpService.create(body);
    }
}
