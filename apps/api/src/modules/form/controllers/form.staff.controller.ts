import { Controller, Delete, Get, Post, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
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
    RequireAnyPermission,
    RequirePermission,
} from '@modules/auth/decorators/auth.permission.decorator';
import { FormDetailSchema, FormSchema } from '@modules/form/dtos/form.dto';
import type { FormDetailDto, FormDto } from '@modules/form/dtos/form.dto';
import { FormFieldSchema } from '@modules/form/dtos/form.field.dto';
import type { FormFieldDto } from '@modules/form/dtos/form.field.dto';
import { FormCreateRequestSchema } from '@modules/form/dtos/request/form.create.request.dto';
import type { FormCreateRequestDto } from '@modules/form/dtos/request/form.create.request.dto';
import { FormFieldCreateRequestSchema } from '@modules/form/dtos/request/form.field-create.request.dto';
import type { FormFieldCreateRequestDto } from '@modules/form/dtos/request/form.field-create.request.dto';
import { FormFieldGetRequestSchema } from '@modules/form/dtos/request/form.field-get.request.dto';
import type { FormFieldGetRequestDto } from '@modules/form/dtos/request/form.field-get.request.dto';
import { FormFieldReorderRequestSchema } from '@modules/form/dtos/request/form.field-reorder.request.dto';
import type { FormFieldReorderRequestDto } from '@modules/form/dtos/request/form.field-reorder.request.dto';
import { FormFieldUpdateRequestSchema } from '@modules/form/dtos/request/form.field-update.request.dto';
import type { FormFieldUpdateRequestDto } from '@modules/form/dtos/request/form.field-update.request.dto';
import { FormGetRequestSchema } from '@modules/form/dtos/request/form.get.request.dto';
import type { FormGetRequestDto } from '@modules/form/dtos/request/form.get.request.dto';
import { FormLinkWebhookRequestSchema } from '@modules/form/dtos/request/form.link-webhook.request.dto';
import type { FormLinkWebhookRequestDto } from '@modules/form/dtos/request/form.link-webhook.request.dto';
import { FormStaffListRequestSchema } from '@modules/form/dtos/request/form.staff-list.request.dto';
import type { FormStaffListRequestDto } from '@modules/form/dtos/request/form.staff-list.request.dto';
import { FormUpdateRequestSchema } from '@modules/form/dtos/request/form.update.request.dto';
import type { FormUpdateRequestDto } from '@modules/form/dtos/request/form.update.request.dto';
import { FormHttpService } from '@modules/form/services/form.http.service';

const FieldDeleteSuccessSchema = z.object({
    success: z.boolean(),
});

@Controller({ version: '1', path: '/form' })
@ApiTags('Forms')
export class FormStaffController {
    constructor(private readonly formHttpService: FormHttpService) {}

    @Get('/list')
    @ApiSuccessResponse('List event forms', FormSchema, 200, 'paginated')
    @RequireAnyPermission([...DashboardEventPermissions])
    async list(
        @Query({ schema: FormStaffListRequestSchema })
        query: FormStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<FormDto>> {
        return this.formHttpService.getListOffsetByStaff(query);
    }

    @Get('/get/:id')
    @ApiSuccessResponse('Get a form by ID', FormDetailSchema, 200)
    @RequireAnyPermission([...DashboardEventPermissions])
    async get(
        @Param({ schema: FormGetRequestSchema }) params: FormGetRequestDto,
    ): Promise<IResponseReturn<FormDetailDto>> {
        return this.formHttpService.getOneById(params);
    }

    @Post('/create')
    @ApiSuccessResponse('Create an event form', FormDetailSchema, 201)
    @RequirePermission('events.create')
    async create(
        @Body({ schema: FormCreateRequestSchema }) body: FormCreateRequestDto,
    ): Promise<IResponseReturn<FormDetailDto>> {
        return this.formHttpService.create(body);
    }

    @Put('/update/:id')
    @ApiSuccessResponse('Update an event form', FormSchema, 200)
    @RequirePermission('events.create')
    async update(
        @Param({ schema: FormGetRequestSchema }) params: FormGetRequestDto,
        @Body({ schema: FormUpdateRequestSchema }) body: FormUpdateRequestDto,
    ): Promise<IResponseReturn<FormDto>> {
        return this.formHttpService.update(params, body);
    }

    @Post('/archive/:id')
    @ApiSuccessResponse('Archive an event form', FormSchema, 200)
    @RequirePermission('events.create')
    async archive(
        @Param({ schema: FormGetRequestSchema }) params: FormGetRequestDto,
    ): Promise<IResponseReturn<FormDto>> {
        return this.formHttpService.archive(params);
    }

    @Post('/field/create')
    @ApiSuccessResponse('Create a form field', FormFieldSchema, 201)
    @RequirePermission('events.create')
    async createField(
        @Body({ schema: FormFieldCreateRequestSchema })
        body: FormFieldCreateRequestDto,
    ): Promise<IResponseReturn<FormFieldDto>> {
        return this.formHttpService.createField(body);
    }

    @Put('/field/update/:fieldId')
    @ApiSuccessResponse('Update a form field', FormFieldSchema, 200)
    @RequirePermission('events.create')
    async updateField(
        @Param({ schema: FormFieldGetRequestSchema })
        params: FormFieldGetRequestDto,
        @Body({ schema: FormFieldUpdateRequestSchema })
        body: FormFieldUpdateRequestDto,
    ): Promise<IResponseReturn<FormFieldDto>> {
        return this.formHttpService.updateField(params, body);
    }

    @Put('/field/reorder/:id')
    @ApiSuccessResponse('Reorder form fields', FormFieldSchema, 200, 'list')
    @RequirePermission('events.create')
    async reorderFields(
        @Param({ schema: FormGetRequestSchema }) params: FormGetRequestDto,
        @Body({ schema: FormFieldReorderRequestSchema })
        body: FormFieldReorderRequestDto,
    ): Promise<IResponseReturn<FormFieldDto[]>> {
        return this.formHttpService.reorderFields(params, body);
    }

    @Delete('/field/delete/:fieldId')
    @ApiSuccessResponse('Delete a form field', FieldDeleteSuccessSchema, 200)
    @RequirePermission('events.create')
    async deleteField(
        @Param({ schema: FormFieldGetRequestSchema })
        params: FormFieldGetRequestDto,
    ): Promise<IResponseReturn<{ success: boolean }>> {
        return this.formHttpService.deleteField(params);
    }

    @Post('/open/:id')
    @ApiSuccessResponse('Open form registration', FormSchema, 200)
    @RequirePermission('events.create')
    async open(
        @Param({ schema: FormGetRequestSchema }) params: FormGetRequestDto,
    ): Promise<IResponseReturn<FormDto>> {
        return this.formHttpService.open(params);
    }

    @Post('/close/:id')
    @ApiSuccessResponse('Close form registration', FormSchema, 200)
    @RequirePermission('events.create')
    async close(
        @Param({ schema: FormGetRequestSchema }) params: FormGetRequestDto,
    ): Promise<IResponseReturn<FormDto>> {
        return this.formHttpService.close(params);
    }

    @Post('/link-webhook/:id')
    @ApiSuccessResponse('Link an MCID webhook manually', FormSchema, 200)
    @RequirePermission('events.create')
    async linkWebhook(
        @Param({ schema: FormGetRequestSchema }) params: FormGetRequestDto,
        @Body({ schema: FormLinkWebhookRequestSchema })
        body: FormLinkWebhookRequestDto,
    ): Promise<IResponseReturn<FormDto>> {
        return this.formHttpService.linkWebhook(params, body);
    }

    @Post('/sync-webhook/:id')
    @ApiSuccessResponse('Sync form schema with MCID webhook', FormSchema, 200)
    @RequirePermission('events.create')
    async syncWebhook(
        @Param({ schema: FormGetRequestSchema }) params: FormGetRequestDto,
    ): Promise<IResponseReturn<FormDto>> {
        return this.formHttpService.syncWebhook(params);
    }
}
