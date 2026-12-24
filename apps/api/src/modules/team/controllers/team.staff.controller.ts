import { Controller, Delete, Get, HttpStatus, Post, Put } from '@nestjs/common';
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
import { TeamCommentSchema } from '@modules/team/dtos/team.comment.dto';
import type { TeamCommentDto } from '@modules/team/dtos/team.comment.dto';
import { TeamCommentCreateRequestSchema } from '@modules/team/dtos/request/team.comment.create.request.dto';
import type { TeamCommentCreateRequestDto } from '@modules/team/dtos/request/team.comment.create.request.dto';
import { TeamCommentGetRequestSchema } from '@modules/team/dtos/request/team.comment.get.request.dto';
import type { TeamCommentGetRequestDto } from '@modules/team/dtos/request/team.comment.get.request.dto';
import { TeamCommentHttpService } from '@modules/team/services/team.comment.http.service';
import { TeamSchema } from '@modules/team/dtos/team.dto';
import type { TeamDto } from '@modules/team/dtos/team.dto';
import { TeamCreateRequestSchema } from '@modules/team/dtos/request/team.create.request.dto';
import type { TeamCreateRequestDto } from '@modules/team/dtos/request/team.create.request.dto';
import { TeamGetRequestSchema } from '@modules/team/dtos/request/team.get.request.dto';
import type { TeamGetRequestDto } from '@modules/team/dtos/request/team.get.request.dto';
import { TeamStaffListRequestSchema } from '@modules/team/dtos/request/team.staff-list.request.dto';
import type { TeamStaffListRequestDto } from '@modules/team/dtos/request/team.staff-list.request.dto';
import { TeamUpdateRequestSchema } from '@modules/team/dtos/request/team.update.request.dto';
import type { TeamUpdateRequestDto } from '@modules/team/dtos/request/team.update.request.dto';
import { TeamHttpService } from '@modules/team/services/team.http.service';

@Controller({ version: '1', path: '/team' })
@ApiTags('Teams')
export class TeamStaffController {
    constructor(
        private readonly teamHttpService: TeamHttpService,
        private readonly teamCommentHttpService: TeamCommentHttpService,
    ) {}

    @Get('/list')
    @ApiSuccessResponse('List event teams', TeamSchema, 200, 'paginated')
    @RequireAnyPermission([...DashboardEventPermissions])
    async list(
        @Query({
            schema: TeamStaffListRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        query: TeamStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<TeamDto>> {
        return this.teamHttpService.getListOffsetByStaff(query);
    }

    @Get('/get/:id')
    @ApiSuccessResponse('Get a team by ID', TeamSchema, 200)
    @RequireAnyPermission([...DashboardEventPermissions])
    async get(
        @Param({
            schema: TeamGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: TeamGetRequestDto,
    ): Promise<IResponseReturn<TeamDto>> {
        return this.teamHttpService.getOneById(params);
    }

    @Post('/create')
    @ApiSuccessResponse('Create an event team', TeamSchema, 201)
    @RequirePermission('events.create')
    async create(
        @Body({
            schema: TeamCreateRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        body: TeamCreateRequestDto,
    ): Promise<IResponseReturn<TeamDto>> {
        return this.teamHttpService.create(body);
    }

    @Put('/update/:id')
    @ApiSuccessResponse('Update an event team', TeamSchema, 200)
    @RequirePermission('events.create')
    async update(
        @Param({
            schema: TeamGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: TeamGetRequestDto,
        @Body({
            schema: TeamUpdateRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        body: TeamUpdateRequestDto,
    ): Promise<IResponseReturn<TeamDto>> {
        return this.teamHttpService.update(params, body);
    }

    @Post('/archive/:id')
    @ApiSuccessResponse('Archive an event team', TeamSchema, 201)
    @RequirePermission('events.create')
    async archive(
        @Param({
            schema: TeamGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: TeamGetRequestDto,
    ): Promise<IResponseReturn<TeamDto>> {
        return this.teamHttpService.archive(params);
    }

    // Shows a team named on the public form in the form's team list (issue #153).
    @Post('/approve/:id')
    @ApiSuccessResponse(
        'Approve an event team so the registration form lists it',
        TeamSchema,
        201,
    )
    @RequirePermission('events.create')
    async approve(
        @Param({
            schema: TeamGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: TeamGetRequestDto,
    ): Promise<IResponseReturn<TeamDto>> {
        return this.teamHttpService.approve(params);
    }

    // Internal notes about a team's people: HR and reviewers read and write them, not every dashboard member.
    @Get('/comment/list/:id')
    @ApiSuccessResponse(
        'List the comments of a team, oldest first',
        TeamCommentSchema,
        200,
        'list',
    )
    @RequireAnyPermission(['events.create', 'events.review'])
    async listComments(
        @Param({
            schema: TeamGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: TeamGetRequestDto,
    ): Promise<IResponseReturn<TeamCommentDto[]>> {
        return this.teamCommentHttpService.getListByTeamId(params);
    }

    @Post('/comment/create/:id')
    @ApiSuccessResponse('Leave a comment on a team', TeamCommentSchema, 201)
    @RequireAnyPermission(['events.create', 'events.review'])
    async createComment(
        @Param({
            schema: TeamGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: TeamGetRequestDto,
        @Body({
            schema: TeamCommentCreateRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        body: TeamCommentCreateRequestDto,
        @CurrentDiscordId() discordId: string,
    ): Promise<IResponseReturn<TeamCommentDto>> {
        return this.teamCommentHttpService.create(params, body, discordId);
    }

    @Delete('/comment/delete/:id')
    @ApiSuccessResponse('Delete a team comment', TeamCommentSchema, 200)
    @RequirePermission('events.create')
    async deleteComment(
        @Param({
            schema: TeamCommentGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: TeamCommentGetRequestDto,
    ): Promise<IResponseReturn<TeamCommentDto>> {
        return this.teamCommentHttpService.delete(params);
    }
}
