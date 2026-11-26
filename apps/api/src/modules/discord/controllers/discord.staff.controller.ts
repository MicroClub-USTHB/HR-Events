import {
    Controller,
    Delete,
    Get,
    HttpCode,
    HttpStatus,
    Post,
    Put,
} from '@nestjs/common';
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
import { DiscordSchema } from '@modules/discord/dtos/discord.dto';
import type { DiscordDto } from '@modules/discord/dtos/discord.dto';
import { DiscordLayoutSchema } from '@modules/discord/dtos/discord.layout.dto';
import type { DiscordLayoutDto } from '@modules/discord/dtos/discord.layout.dto';
import { DiscordGetRequestSchema } from '@modules/discord/dtos/request/discord.get.request.dto';
import type { DiscordGetRequestDto } from '@modules/discord/dtos/request/discord.get.request.dto';
import { DiscordLinkRequestSchema } from '@modules/discord/dtos/request/discord.link.request.dto';
import type { DiscordLinkRequestDto } from '@modules/discord/dtos/request/discord.link.request.dto';
import { DiscordProvisionRequestSchema } from '@modules/discord/dtos/request/discord.provision.request.dto';
import type { DiscordProvisionRequestDto } from '@modules/discord/dtos/request/discord.provision.request.dto';
import { DiscordLayoutCreateRequestSchema } from '@modules/discord/dtos/request/discord.layout.create.request.dto';
import type { DiscordLayoutCreateRequestDto } from '@modules/discord/dtos/request/discord.layout.create.request.dto';
import { DiscordLayoutGetRequestSchema } from '@modules/discord/dtos/request/discord.layout.get.request.dto';
import type { DiscordLayoutGetRequestDto } from '@modules/discord/dtos/request/discord.layout.get.request.dto';
import { DiscordLayoutStaffListRequestSchema } from '@modules/discord/dtos/request/discord.layout.staff-list.request.dto';
import type { DiscordLayoutStaffListRequestDto } from '@modules/discord/dtos/request/discord.layout.staff-list.request.dto';
import { DiscordHttpService } from '@modules/discord/services/discord.http.service';
import { DiscordLayoutHttpService } from '@modules/discord/services/discord.layout.http.service';

const NullableDiscordSchema = DiscordSchema.nullable();

@Controller({ version: '1', path: '/discord' })
@ApiTags('Discord')
export class DiscordStaffController {
    constructor(private readonly discordHttpService: DiscordHttpService) {}

    @Get('/get/:eventId')
    @ApiSuccessResponse(
        'Get Discord state for an event',
        NullableDiscordSchema,
        200,
    )
    @RequireAnyPermission([...DashboardEventPermissions])
    async get(
        @Param({
            schema: DiscordGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: DiscordGetRequestDto,
    ): Promise<IResponseReturn<DiscordDto | null>> {
        return this.discordHttpService.getOneByEventId(params);
    }

    @Put('/link/:eventId')
    @ApiSuccessResponse('Link a Discord guild to an event', DiscordSchema, 200)
    @RequirePermission('events.create')
    async link(
        @Param({
            schema: DiscordGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: DiscordGetRequestDto,
        @Body({
            schema: DiscordLinkRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        body: DiscordLinkRequestDto,
    ): Promise<IResponseReturn<DiscordDto>> {
        return this.discordHttpService.link(params, body);
    }

    @Delete('/unlink/:eventId')
    @ApiSuccessResponse('Unlink Discord from an event', DiscordSchema, 200)
    @RequirePermission('events.create')
    async unlink(
        @Param({
            schema: DiscordGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: DiscordGetRequestDto,
    ): Promise<IResponseReturn<DiscordDto>> {
        return this.discordHttpService.unlink(params);
    }

    @Post('/provision/:eventId')
    @ApiSuccessResponse('Provision an event Discord layout', DiscordSchema, 200)
    @HttpCode(HttpStatus.OK)
    @RequirePermission('events.create')
    async provision(
        @Param({
            schema: DiscordGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: DiscordGetRequestDto,
        @Body({
            schema: DiscordProvisionRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        body: DiscordProvisionRequestDto,
    ): Promise<IResponseReturn<DiscordDto>> {
        return this.discordHttpService.provision(params, body);
    }

    @Post('/scheduled-event/:eventId')
    @ApiSuccessResponse(
        'Create an event Discord scheduled event',
        DiscordSchema,
        200,
    )
    @HttpCode(HttpStatus.OK)
    @RequirePermission('events.create')
    async createScheduledEvent(
        @Param({
            schema: DiscordGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: DiscordGetRequestDto,
    ): Promise<IResponseReturn<DiscordDto>> {
        return this.discordHttpService.createScheduledEvent(params);
    }
}

@Controller({ version: '1', path: '/discord-layout' })
@ApiTags('Discord layout templates')
export class DiscordLayoutStaffController {
    constructor(
        private readonly discordLayoutHttpService: DiscordLayoutHttpService,
    ) {}

    @Get('/list')
    @ApiSuccessResponse(
        'List Discord layout templates',
        DiscordLayoutSchema,
        200,
        'paginated',
    )
    @RequireAnyPermission([...DashboardEventPermissions])
    async list(
        @Query({
            schema: DiscordLayoutStaffListRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        query: DiscordLayoutStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<DiscordLayoutDto>> {
        return this.discordLayoutHttpService.getListOffsetByStaff(query);
    }

    @Get('/get/:id')
    @ApiSuccessResponse(
        'Get a Discord layout template by ID',
        DiscordLayoutSchema,
        200,
    )
    @RequireAnyPermission([...DashboardEventPermissions])
    async get(
        @Param({
            schema: DiscordLayoutGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: DiscordLayoutGetRequestDto,
    ): Promise<IResponseReturn<DiscordLayoutDto>> {
        return this.discordLayoutHttpService.getOneById(params);
    }

    @Post('/create')
    @ApiSuccessResponse(
        'Create a Discord layout template',
        DiscordLayoutSchema,
        201,
    )
    @RequirePermission('events.create')
    async create(
        @Body({
            schema: DiscordLayoutCreateRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        body: DiscordLayoutCreateRequestDto,
        @CurrentDiscordId() discordId: string,
    ): Promise<IResponseReturn<DiscordLayoutDto>> {
        return this.discordLayoutHttpService.create(body, discordId);
    }

    @Put('/update/:id')
    @ApiSuccessResponse(
        'Update a Discord layout template',
        DiscordLayoutSchema,
        200,
    )
    @RequirePermission('events.create')
    async update(
        @Param({
            schema: DiscordLayoutGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: DiscordLayoutGetRequestDto,
        @Body({
            schema: DiscordLayoutCreateRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        body: DiscordLayoutCreateRequestDto,
        @CurrentDiscordId() discordId: string,
    ): Promise<IResponseReturn<DiscordLayoutDto>> {
        return this.discordLayoutHttpService.update(params, body, discordId);
    }

    @Delete('/delete/:id')
    @ApiSuccessResponse(
        'Delete a Discord layout template',
        DiscordLayoutSchema,
        200,
    )
    @RequirePermission('events.create')
    async delete(
        @Param({
            schema: DiscordLayoutGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: DiscordLayoutGetRequestDto,
    ): Promise<IResponseReturn<DiscordLayoutDto>> {
        return this.discordLayoutHttpService.delete(params);
    }
}
