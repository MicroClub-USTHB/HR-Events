import { Controller, Delete, Get, HttpStatus, Post, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ApiSuccessResponse } from '@app/decorators/app.swagger.decorator';
import {
    Body,
    Param,
    Query,
} from '@common/request/decorators/request.decorator';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import {
    CurrentDiscordId,
    RequireAnyPermission,
    RequirePermission,
} from '@modules/auth/decorators/auth.permission.decorator';
import type {
    EmailTemplateDto,
    EmailTemplatePreviewDto,
} from '@modules/email/dtos/email.template.dto';
import {
    EmailTemplatePreviewSchema,
    EmailTemplateSchema,
} from '@modules/email/dtos/email.template.dto';
import { EmailTemplateCreateRequestSchema } from '@modules/email/dtos/request/email.template.create.request.dto';
import type { EmailTemplateCreateRequestDto } from '@modules/email/dtos/request/email.template.create.request.dto';
import { EmailTemplateGetRequestSchema } from '@modules/email/dtos/request/email.template.get.request.dto';
import type { EmailTemplateGetRequestDto } from '@modules/email/dtos/request/email.template.get.request.dto';
import { EmailTemplateListRequestSchema } from '@modules/email/dtos/request/email.template.list.request.dto';
import type { EmailTemplateListRequestDto } from '@modules/email/dtos/request/email.template.list.request.dto';
import { EmailTemplatePreviewRequestSchema } from '@modules/email/dtos/request/email.template.preview.request.dto';
import type { EmailTemplatePreviewRequestDto } from '@modules/email/dtos/request/email.template.preview.request.dto';
import { EmailTemplateUpdateRequestSchema } from '@modules/email/dtos/request/email.template.update.request.dto';
import type { EmailTemplateUpdateRequestDto } from '@modules/email/dtos/request/email.template.update.request.dto';
import { EmailTemplateHttpService } from '@modules/email/services/email.template.http.service';

@Controller({ version: '1', path: '/email-template' })
@ApiTags('Email templates')
export class EmailStaffController {
    constructor(
        private readonly emailTemplateHttpService: EmailTemplateHttpService,
    ) {}

    @Get('/list')
    @ApiSuccessResponse(
        'List email templates',
        EmailTemplateSchema,
        200,
        'list',
    )
    @RequireAnyPermission(['events.create', 'events.email.send'])
    async list(
        @Query({
            schema: EmailTemplateListRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        query: EmailTemplateListRequestDto,
    ): Promise<IResponseReturn<EmailTemplateDto[]>> {
        return this.emailTemplateHttpService.getListByStaff(query);
    }

    @Get('/get/:id')
    @ApiSuccessResponse('Get an email template by ID', EmailTemplateSchema, 200)
    @RequireAnyPermission(['events.create', 'events.email.send'])
    async get(
        @Param({
            schema: EmailTemplateGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: EmailTemplateGetRequestDto,
    ): Promise<IResponseReturn<EmailTemplateDto>> {
        return this.emailTemplateHttpService.getOneById(params);
    }

    @Post('/create')
    @ApiSuccessResponse('Create an email template', EmailTemplateSchema, 201)
    @RequirePermission('events.create')
    async create(
        @Body({
            schema: EmailTemplateCreateRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        body: EmailTemplateCreateRequestDto,
        @CurrentDiscordId() discordId: string,
    ): Promise<IResponseReturn<EmailTemplateDto>> {
        return this.emailTemplateHttpService.create(body, discordId);
    }

    @Put('/update/:id')
    @ApiSuccessResponse('Update an email template', EmailTemplateSchema, 200)
    @RequirePermission('events.create')
    async update(
        @Param({
            schema: EmailTemplateGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: EmailTemplateGetRequestDto,
        @Body({
            schema: EmailTemplateUpdateRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        body: EmailTemplateUpdateRequestDto,
        @CurrentDiscordId() discordId: string,
    ): Promise<IResponseReturn<EmailTemplateDto>> {
        return this.emailTemplateHttpService.update(params, body, discordId);
    }

    @Delete('/delete/:id')
    @ApiSuccessResponse('Delete an email template', EmailTemplateSchema, 200)
    @RequirePermission('events.create')
    async delete(
        @Param({
            schema: EmailTemplateGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: EmailTemplateGetRequestDto,
    ): Promise<IResponseReturn<EmailTemplateDto>> {
        return this.emailTemplateHttpService.delete(params);
    }

    @Post('/preview')
    @ApiSuccessResponse(
        'Preview a rendered email template',
        EmailTemplatePreviewSchema,
        201,
    )
    @RequireAnyPermission(['events.create', 'events.email.send'])
    async preview(
        @Body({
            schema: EmailTemplatePreviewRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        body: EmailTemplatePreviewRequestDto,
    ): Promise<IResponseReturn<EmailTemplatePreviewDto>> {
        return this.emailTemplateHttpService.preview(body);
    }
}
