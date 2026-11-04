import { Injectable } from '@nestjs/common';
import type { EmailTemplateKind } from '@hr-event/contracts';
import { AppUnknownException } from '@app/exceptions/app.unknown.exception';
import { DatabaseUtil } from '@common/database/utils/database.util';
import { EventDomain } from '@modules/event/domains/event.domain';
import { PersonTypeDomain } from '@modules/person/domains/person.type.domain';
import {
    EmailTemplateQrPreviewValue,
    EmailTemplateSample,
} from '@modules/email/constants/email.constant';
import type { EmailTemplateCreateRequestDto } from '@modules/email/dtos/request/email.template.create.request.dto';
import type { EmailTemplatePreviewRequestDto } from '@modules/email/dtos/request/email.template.preview.request.dto';
import type { EmailTemplateUpdateRequestDto } from '@modules/email/dtos/request/email.template.update.request.dto';
import { EmailTemplateDuplicateScopeException } from '@modules/email/exceptions/email.template.duplicate-scope.exception';
import { EmailTemplateNotFoundException } from '@modules/email/exceptions/email.template.not-found.exception';
import { EmailTemplateUnknownVariableException } from '@modules/email/exceptions/email.template.unknown-variable.exception';
import type {
    IEmailTemplate,
    IEmailTemplateVariables,
} from '@modules/email/interfaces/email.template.interface';
import { EmailTemplateRepository } from '@modules/email/repositories/email.template.repository';
import {
    allowedEmailVariables,
    findUnknownEmailVariables,
    formatEmailEventDate,
    renderEmailTemplate,
} from '@modules/email/utils/email.template.render.util';

/** Lower is better: event + type, event, default + type, default. */
function specificity(template: IEmailTemplate): number {
    return (template.eventId ? 0 : 2) + (template.personTypeId ? 0 : 1);
}

@Injectable()
export class EmailTemplateDomain {
    constructor(
        private readonly emailTemplateRepository: EmailTemplateRepository,
        private readonly eventDomain: EventDomain,
        private readonly personTypeDomain: PersonTypeDomain,
        private readonly databaseUtil: DatabaseUtil,
    ) {}

    private assertVariables(
        kind: EmailTemplateKind,
        subject: string,
        body: string,
    ): void {
        const unknown = findUnknownEmailVariables([subject, body], kind);
        if (unknown.length > 0) {
            throw new EmailTemplateUnknownVariableException(
                unknown,
                allowedEmailVariables(kind),
            );
        }
    }

    async getListByStaff(eventId: string | null): Promise<IEmailTemplate[]> {
        if (eventId) {
            await this.eventDomain.getOneById(eventId);
        }

        return this.emailTemplateRepository.findByScope(eventId);
    }

    async getOneById(id: string): Promise<IEmailTemplate> {
        const template = await this.emailTemplateRepository.findOneById(id);
        if (!template) {
            throw new EmailTemplateNotFoundException();
        }

        return template;
    }

    /** The template a send uses: event + type, event, default + type, default. */
    async resolve(
        eventId: string,
        personTypeId: string | null,
        kind: EmailTemplateKind,
    ): Promise<IEmailTemplate> {
        const candidates = await this.emailTemplateRepository.findCandidates(
            eventId,
            personTypeId,
            kind,
        );
        const best = candidates.sort(
            (left, right) => specificity(left) - specificity(right),
        )[0];
        if (!best) {
            throw new EmailTemplateNotFoundException();
        }

        return best;
    }

    render(
        template: { subject: string; body: string },
        variables: IEmailTemplateVariables,
    ): { subject: string; body: string } {
        return renderEmailTemplate(template, variables);
    }

    async create(
        dto: EmailTemplateCreateRequestDto,
        updatedBy: string,
    ): Promise<IEmailTemplate> {
        this.assertVariables(dto.kind, dto.subject, dto.body);
        if (dto.eventId) {
            await this.eventDomain.getOneById(dto.eventId);
        }
        if (dto.personTypeId) {
            await this.personTypeDomain.assertUsable(dto.personTypeId);
        }
        try {
            return await this.emailTemplateRepository.create({
                ...dto,
                updatedBy,
            });
        } catch (error) {
            if (this.databaseUtil.isUniqueViolation(error)) {
                throw new EmailTemplateDuplicateScopeException();
            }
            throw new AppUnknownException(error);
        }
    }

    async update(
        id: string,
        dto: EmailTemplateUpdateRequestDto,
        updatedBy: string,
    ): Promise<IEmailTemplate> {
        const existing = await this.getOneById(id);
        this.assertVariables(existing.kind, dto.subject, dto.body);
        const updated = await this.emailTemplateRepository.updateById(id, {
            ...dto,
            updatedBy,
        });
        if (!updated) {
            throw new EmailTemplateNotFoundException();
        }

        return updated;
    }

    /** Removes a template; a send then falls back to the next one in the lookup order. */
    async delete(id: string): Promise<IEmailTemplate> {
        const deleted = await this.emailTemplateRepository.deleteById(id);
        if (!deleted) {
            throw new EmailTemplateNotFoundException();
        }

        return deleted;
    }

    /** Renders unsaved text for a sample event person; nothing is stored. */
    async preview(
        dto: EmailTemplatePreviewRequestDto,
    ): Promise<{ subject: string; body: string }> {
        this.assertVariables(dto.kind, dto.subject, dto.body);
        const event = dto.eventId
            ? await this.eventDomain.getOneById(dto.eventId)
            : null;
        const variables: IEmailTemplateVariables = {
            name: dto.sample?.name ?? EmailTemplateSample.name,
            personType:
                dto.sample?.personType ?? EmailTemplateSample.personType,
            teamName: dto.sample?.teamName ?? EmailTemplateSample.teamName,
            eventName: event?.name ?? EmailTemplateSample.eventName,
            eventDate:
                (event && formatEmailEventDate(event.startsAt)) ??
                EmailTemplateSample.eventDate,
            eventLocation: event?.location ?? EmailTemplateSample.eventLocation,
            qrCode: EmailTemplateQrPreviewValue,
        };

        return renderEmailTemplate(dto, variables);
    }
}
