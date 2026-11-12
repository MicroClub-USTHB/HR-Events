import { Injectable } from '@nestjs/common';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type {
    IResponsePaginationReturn,
    IResponseReturn,
} from '@common/response/interfaces/response.interface';
import { FormDomain } from '@modules/form/domains/form.domain';
import type { FormDetailDto, FormDto } from '@modules/form/dtos/form.dto';
import type { FormFieldDto } from '@modules/form/dtos/form.field.dto';
import type { PublicFormDto } from '@modules/form/dtos/form.public.dto';
import type { FormCreateRequestDto } from '@modules/form/dtos/request/form.create.request.dto';
import type { FormFieldCreateRequestDto } from '@modules/form/dtos/request/form.field-create.request.dto';
import type { FormFieldGetRequestDto } from '@modules/form/dtos/request/form.field-get.request.dto';
import type { FormFieldReorderRequestDto } from '@modules/form/dtos/request/form.field-reorder.request.dto';
import type { FormFieldUpdateRequestDto } from '@modules/form/dtos/request/form.field-update.request.dto';
import type { FormGetRequestDto } from '@modules/form/dtos/request/form.get.request.dto';
import type { FormLinkWebhookRequestDto } from '@modules/form/dtos/request/form.link-webhook.request.dto';
import type { FormPublicGetRequestDto } from '@modules/form/dtos/request/form.public-get.request.dto';
import type { FormStaffListRequestDto } from '@modules/form/dtos/request/form.staff-list.request.dto';
import type { FormUpdateRequestDto } from '@modules/form/dtos/request/form.update.request.dto';
import { FormUtil } from '@modules/form/utils/form.util';

@Injectable()
export class FormHttpService {
    constructor(
        private readonly formDomain: FormDomain,
        private readonly formUtil: FormUtil,
        private readonly paginationService: PaginationService,
    ) {}

    async getListOffsetByStaff(
        query: FormStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<FormDto>> {
        const { eventId, purpose, status, ...paginationQuery } = query;
        const params = this.paginationService.offset(paginationQuery);
        const { data, ...others } = await this.formDomain.getListOffsetByStaff(
            params,
            {
                eventId,
                purpose,
                status,
            },
        );
        const items = data.map(form => this.formUtil.mapDto(form));

        return { data: items, ...others };
    }

    async getOneById({
        id,
    }: FormGetRequestDto): Promise<IResponseReturn<FormDetailDto>> {
        const form = await this.formDomain.getOneById(id);
        const data = this.formUtil.mapDetailDto(form, form.fields);

        return { data };
    }

    async create(
        body: FormCreateRequestDto,
    ): Promise<IResponseReturn<FormDetailDto>> {
        const form = await this.formDomain.create(body);
        const data = this.formUtil.mapDetailDto(form, form.fields);

        return { data };
    }

    async update(
        { id }: FormGetRequestDto,
        body: FormUpdateRequestDto,
    ): Promise<IResponseReturn<FormDto>> {
        const form = await this.formDomain.update(id, body);
        const data = this.formUtil.mapDto(form);

        return { data };
    }

    async archive({
        id,
    }: FormGetRequestDto): Promise<IResponseReturn<FormDto>> {
        const form = await this.formDomain.archive(id);
        const data = this.formUtil.mapDto(form);

        return { data };
    }

    async createField(
        body: FormFieldCreateRequestDto,
    ): Promise<IResponseReturn<FormFieldDto>> {
        const field = await this.formDomain.createField(body);
        const data = this.formUtil.mapFieldDto(field);

        return { data };
    }

    async updateField(
        { fieldId }: FormFieldGetRequestDto,
        body: FormFieldUpdateRequestDto,
    ): Promise<IResponseReturn<FormFieldDto>> {
        const field = await this.formDomain.updateField(fieldId, body);
        const data = this.formUtil.mapFieldDto(field);

        return { data };
    }

    async reorderFields(
        { id: formId }: FormGetRequestDto,
        { fieldIds }: FormFieldReorderRequestDto,
    ): Promise<IResponseReturn<FormFieldDto[]>> {
        const fields = await this.formDomain.reorderFields(formId, fieldIds);
        const data = fields.map(f => this.formUtil.mapFieldDto(f));

        return { data };
    }

    async deleteField({
        fieldId,
    }: FormFieldGetRequestDto): Promise<IResponseReturn<{ success: boolean }>> {
        const success = await this.formDomain.deleteField(fieldId);

        return { data: { success } };
    }

    async open({ id }: FormGetRequestDto): Promise<IResponseReturn<FormDto>> {
        const form = await this.formDomain.open(id);
        const data = this.formUtil.mapDto(form);

        return { data };
    }

    async close({ id }: FormGetRequestDto): Promise<IResponseReturn<FormDto>> {
        const form = await this.formDomain.close(id);
        const data = this.formUtil.mapDto(form);

        return { data };
    }

    async linkWebhook(
        { id }: FormGetRequestDto,
        body: FormLinkWebhookRequestDto,
    ): Promise<IResponseReturn<FormDto>> {
        const form = await this.formDomain.linkWebhook(
            id,
            body.webhookId,
            body.signingSecret,
        );
        const data = this.formUtil.mapDto(form);

        return { data };
    }

    async syncWebhook({
        id,
    }: FormGetRequestDto): Promise<IResponseReturn<FormDto>> {
        const form = await this.formDomain.syncWebhook(id);
        const data = this.formUtil.mapDto(form);

        return { data };
    }

    async getPublicDefinition({
        slug,
    }: FormPublicGetRequestDto): Promise<IResponseReturn<PublicFormDto>> {
        const data = await this.formDomain.getPublicDefinition(slug);
        return { data };
    }
}
