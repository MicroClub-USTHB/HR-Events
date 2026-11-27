import { Injectable } from '@nestjs/common';
import {
    FormClientRefFieldKey,
    FormDescriptionMaxLength,
    FormShortTextMaxLength,
} from '@modules/form/constants/form.constant';
import { EnumFormFieldType } from '@modules/form/enums/form.field-type.enum';
import type { IFormField } from '@modules/form/interfaces/form.field.interface';
import { TeamNameMaxLength } from '@modules/team/constants/team.constant';

/**
 * One field of an MCID flat form schema (`@mcid/form-schema` `Field`).
 */
export interface IMcidSchemaField {
    key: string;
    type: string;
    label?: string;
    description?: string;
    required: boolean;
    minLength?: number;
    maxLength?: number;
    min?: number | string;
    max?: number | string;
    integer?: boolean;
    allowedSchemes?: ('http' | 'https')[];
    options?: { value: string }[];
}

/**
 * MCID flat form schema (`@mcid/form-schema` `FlatFormSchema`).
 */
export interface IMcidWebhookSchema {
    version: 1;
    fields: IMcidSchemaField[];
}

@Injectable()
export class FormMcidSchemaUtil {
    private mapFieldType(type: EnumFormFieldType): string {
        switch (type) {
            case EnumFormFieldType.short_text:
                return 'string';
            case EnumFormFieldType.long_text:
                return 'text';
            case EnumFormFieldType.single_choice:
            case EnumFormFieldType.dropdown:
                return 'enum';
            case EnumFormFieldType.multiple_choice:
                return 'multi_enum';
            case EnumFormFieldType.email:
                return 'email';
            case EnumFormFieldType.phone:
                return 'phone';
            case EnumFormFieldType.file:
                return 'file';
            // The team list changes after the schema is locked: MCID gets the team name as text.
            case EnumFormFieldType.team:
                return 'string';
            case EnumFormFieldType.number:
                return 'number';
            case EnumFormFieldType.date:
                return 'date';
            case EnumFormFieldType.url:
                return 'url';
            case EnumFormFieldType.yes_no:
                return 'boolean';
        }
    }

    private mapField(field: IFormField): IMcidSchemaField {
        const entry: IMcidSchemaField = {
            key: field.key,
            type: this.mapFieldType(field.type),
            label: field.label,
            required: field.required,
        };

        if (field.helpText) {
            entry.description = field.helpText;
        }
        if (
            field.type === EnumFormFieldType.short_text ||
            field.type === EnumFormFieldType.long_text
        ) {
            const cap =
                field.type === EnumFormFieldType.short_text
                    ? FormShortTextMaxLength
                    : FormDescriptionMaxLength;
            // A short text always has a limit; a long text only when HR set one (MCID had none before).
            if (
                field.type === EnumFormFieldType.short_text ||
                field.settings?.maxLength !== undefined
            ) {
                entry.maxLength = Math.min(
                    field.settings?.maxLength ?? cap,
                    cap,
                );
            }
            // MCID's `text` type has no minimum: the platform validator enforces it for long text before sending.
            if (
                field.type === EnumFormFieldType.short_text &&
                field.settings?.minLength !== undefined
            ) {
                entry.minLength = field.settings.minLength;
            }
        }
        if (field.type === EnumFormFieldType.number) {
            if (field.settings?.min !== undefined) {
                entry.min = field.settings.min;
            }
            if (field.settings?.max !== undefined) {
                entry.max = field.settings.max;
            }
            if (field.settings?.integer) {
                entry.integer = true;
            }
        }
        if (field.type === EnumFormFieldType.date) {
            if (field.settings?.min !== undefined) {
                entry.min = field.settings.min;
            }
            if (field.settings?.max !== undefined) {
                entry.max = field.settings.max;
            }
        }
        if (field.type === EnumFormFieldType.url) {
            entry.allowedSchemes = ['http', 'https'];
        }
        if (field.type === EnumFormFieldType.team) {
            entry.maxLength = TeamNameMaxLength;
        }
        if (
            field.type === EnumFormFieldType.single_choice ||
            field.type === EnumFormFieldType.dropdown ||
            field.type === EnumFormFieldType.multiple_choice
        ) {
            entry.options = (field.options ?? []).map(value => ({ value }));
        }

        return entry;
    }

    buildMcidSchema(fields: IFormField[]): IMcidWebhookSchema {
        return {
            version: 1,
            fields: [
                { key: FormClientRefFieldKey, type: 'string', required: true },
                ...fields.map(field => this.mapField(field)),
            ],
        };
    }
}
