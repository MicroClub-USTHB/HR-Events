import { Injectable } from '@nestjs/common';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { EmailTemplateDomain } from '@modules/email/domains/email.template.domain';
import type {
    EmailTemplateDto,
    EmailTemplatePreviewDto,
} from '@modules/email/dtos/email.template.dto';
import type { EmailTemplateCreateRequestDto } from '@modules/email/dtos/request/email.template.create.request.dto';
import type { EmailTemplateGetRequestDto } from '@modules/email/dtos/request/email.template.get.request.dto';
import type { EmailTemplateListRequestDto } from '@modules/email/dtos/request/email.template.list.request.dto';
import type { EmailTemplatePreviewRequestDto } from '@modules/email/dtos/request/email.template.preview.request.dto';
import type { EmailTemplateUpdateRequestDto } from '@modules/email/dtos/request/email.template.update.request.dto';
import { EmailTemplateUtil } from '@modules/email/utils/email.template.util';

@Injectable()
export class EmailTemplateHttpService {
    constructor(
        private readonly emailTemplateDomain: EmailTemplateDomain,
        private readonly emailTemplateUtil: EmailTemplateUtil,
    ) {}

    async getListByStaff({
        eventId,
    }: EmailTemplateListRequestDto): Promise<
        IResponseReturn<EmailTemplateDto[]>
    > {
        const templates = await this.emailTemplateDomain.getListByStaff(
            eventId ?? null,
        );
        const data = templates.map(template =>
            this.emailTemplateUtil.mapDto(template),
        );

        return { data };
    }

    async getOneById({
        id,
    }: EmailTemplateGetRequestDto): Promise<IResponseReturn<EmailTemplateDto>> {
        const template = await this.emailTemplateDomain.getOneById(id);
        const data = this.emailTemplateUtil.mapDto(template);

        return { data };
    }

    async create(
        dto: EmailTemplateCreateRequestDto,
        updatedBy: string,
    ): Promise<IResponseReturn<EmailTemplateDto>> {
        const template = await this.emailTemplateDomain.create(dto, updatedBy);
        const data = this.emailTemplateUtil.mapDto(template);

        return { data };
    }

    async update(
        { id }: EmailTemplateGetRequestDto,
        dto: EmailTemplateUpdateRequestDto,
        updatedBy: string,
    ): Promise<IResponseReturn<EmailTemplateDto>> {
        const template = await this.emailTemplateDomain.update(
            id,
            dto,
            updatedBy,
        );
        const data = this.emailTemplateUtil.mapDto(template);

        return { data };
    }

    async delete({
        id,
    }: EmailTemplateGetRequestDto): Promise<IResponseReturn<EmailTemplateDto>> {
        const template = await this.emailTemplateDomain.delete(id);
        const data = this.emailTemplateUtil.mapDto(template);

        return { data };
    }

    async preview(
        dto: EmailTemplatePreviewRequestDto,
    ): Promise<IResponseReturn<EmailTemplatePreviewDto>> {
        const data = await this.emailTemplateDomain.preview(dto);

        return { data };
    }
}
