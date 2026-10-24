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
import type { TeamDto } from '@modules/team/dtos/team.dto';
import { TeamCreateRequestSchema } from '@modules/team/dtos/request/team.create.request.dto';
import type { TeamCreateRequestDto } from '@modules/team/dtos/request/team.create.request.dto';
import { TeamGetRequestSchema } from '@modules/team/dtos/request/team.get.request.dto';
import type { TeamGetRequestDto } from '@modules/team/dtos/request/team.get.request.dto';
import { TeamStaffListRequestSchema } from '@modules/team/dtos/request/team.staff-list.request.dto';
import type { TeamStaffListRequestDto } from '@modules/team/dtos/request/team.staff-list.request.dto';
import { TeamHttpService } from '@modules/team/services/team.http.service';

@Controller({ version: '1', path: '/team' })
export class TeamStaffController {
    constructor(private readonly teamHttpService: TeamHttpService) {}

    @Get('/list')
    async list(
        @Query({ schema: TeamStaffListRequestSchema })
        query: TeamStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<TeamDto>> {
        return this.teamHttpService.getListOffsetByStaff(query);
    }

    @Get('/get/:id')
    async get(
        @Param({ schema: TeamGetRequestSchema }) params: TeamGetRequestDto,
    ): Promise<IResponseReturn<TeamDto>> {
        return this.teamHttpService.getOneById(params);
    }

    @Post('/create')
    async create(
        @Body({ schema: TeamCreateRequestSchema }) body: TeamCreateRequestDto,
    ): Promise<IResponseReturn<TeamDto>> {
        return this.teamHttpService.create(body);
    }
}
