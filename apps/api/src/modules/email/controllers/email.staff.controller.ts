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
import type { EmailDto } from '@modules/email/dtos/email.dto';
import { EmailCreateRequestSchema } from '@modules/email/dtos/request/email.create.request.dto';
import type { EmailCreateRequestDto } from '@modules/email/dtos/request/email.create.request.dto';
import { EmailGetRequestSchema } from '@modules/email/dtos/request/email.get.request.dto';
import type { EmailGetRequestDto } from '@modules/email/dtos/request/email.get.request.dto';
import { EmailStaffListRequestSchema } from '@modules/email/dtos/request/email.staff-list.request.dto';
import type { EmailStaffListRequestDto } from '@modules/email/dtos/request/email.staff-list.request.dto';
import { EmailHttpService } from '@modules/email/services/email.http.service';

@Controller({ version: '1', path: '/email' })
export class EmailStaffController {
    constructor(private readonly emailHttpService: EmailHttpService) {}

    @Get('/list')
    @RequirePermission('events.email.send')
    async list(
        @Query({ schema: EmailStaffListRequestSchema })
        query: EmailStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<EmailDto>> {
        return this.emailHttpService.getListOffsetByStaff(query);
    }

    @Get('/get/:id')
    @RequireAnyPermission(['events.email.send', 'events.create'])
    async get(
        @Param({ schema: EmailGetRequestSchema }) params: EmailGetRequestDto,
    ): Promise<IResponseReturn<EmailDto>> {
        return this.emailHttpService.getOneById(params);
    }

    @Post('/create')
    @RequirePermission('events.email.send')
    async create(
        @Body({ schema: EmailCreateRequestSchema }) body: EmailCreateRequestDto,
    ): Promise<IResponseReturn<EmailDto>> {
        return this.emailHttpService.create(body);
    }
}
