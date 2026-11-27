import { Injectable } from '@nestjs/common';
import type { FormDetailDto, FormDto } from '@modules/form/dtos/form.dto';
import type { FormFieldDto } from '@modules/form/dtos/form.field.dto';
import type { IFormField } from '@modules/form/interfaces/form.field.interface';
import type { IForm } from '@modules/form/interfaces/form.interface';

@Injectable()
export class FormUtil {
    mapFieldDto(field: IFormField): FormFieldDto {
        return {
            id: field.id,
            formId: field.formId,
            key: field.key,
            type: field.type,
            label: field.label,
            helpText: field.helpText,
            required: field.required,
            options: field.options,
            settings: field.settings,
            position: field.position,
            createdAt: field.createdAt.toISOString(),
            updatedAt: field.updatedAt.toISOString(),
        };
    }

    mapDto(form: IForm): FormDto {
        return {
            id: form.id,
            eventId: form.eventId,
            workflowId: form.workflowId,
            purpose: form.purpose,
            name: form.name,
            description: form.description,
            slug: form.slug,
            status: form.status,
            webhookLinked: Boolean(form.webhookId && form.webhookSecretEnc),
            webhookGoneAt: form.webhookGoneAt
                ? form.webhookGoneAt.toISOString()
                : null,
            archivedAt: form.archivedAt ? form.archivedAt.toISOString() : null,
            createdAt: form.createdAt.toISOString(),
            updatedAt: form.updatedAt.toISOString(),
        };
    }

    mapDetailDto(form: IForm, fields: IFormField[]): FormDetailDto {
        return {
            ...this.mapDto(form),
            fields: fields.map(f => this.mapFieldDto(f)),
        };
    }
}
