import { Injectable } from '@nestjs/common';
import { EnumFormFieldType } from '@modules/form/enums/form.field-type.enum';
import type { IFormField } from '@modules/form/interfaces/form.field.interface';

export interface IMcidSchemaField {
    type: string;
    label: string;
    required: boolean;
    options?: string[];
}

export interface IMcidWebhookSchema {
    fields: Record<
        string,
        IMcidSchemaField | { type: string; required: boolean }
    >;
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
        }
    }

    buildMcidSchema(fields: IFormField[]): IMcidWebhookSchema {
        const schemaFields: Record<
            string,
            IMcidSchemaField | { type: string; required: boolean }
        > = {
            client_ref: { type: 'string', required: true },
        };

        for (const field of fields) {
            const mcidType = this.mapFieldType(field.type);
            const entry: IMcidSchemaField = {
                type: mcidType,
                label: field.label,
                required: field.required,
            };

            if (
                field.options &&
                (field.type === EnumFormFieldType.single_choice ||
                    field.type === EnumFormFieldType.dropdown ||
                    field.type === EnumFormFieldType.multiple_choice)
            ) {
                entry.options = field.options;
            }

            schemaFields[field.key] = entry;
        }

        return { fields: schemaFields };
    }
}
