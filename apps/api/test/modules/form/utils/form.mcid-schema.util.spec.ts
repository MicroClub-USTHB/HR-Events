import { EnumFormFieldType } from '@modules/form/enums/form.field-type.enum';
import type { IFormField } from '@modules/form/interfaces/form.field.interface';
import { FormMcidSchemaUtil } from '@modules/form/utils/form.mcid-schema.util';

describe('FormMcidSchemaUtil', () => {
    const schemaUtil = new FormMcidSchemaUtil();

    it('builds an MCID webhook schema with client_ref and maps field types properly', () => {
        const fields: IFormField[] = [
            {
                id: '1',
                formId: 'f1',
                key: 'discord_id',
                type: EnumFormFieldType.short_text,
                label: 'Discord ID',
                helpText: null,
                required: true,
                options: null,
                position: 1,
                createdAt: new Date(),
                updatedAt: new Date(),
            },
            {
                id: '2',
                formId: 'f1',
                key: 'bio',
                type: EnumFormFieldType.long_text,
                label: 'Biography',
                helpText: null,
                required: false,
                options: null,
                position: 2,
                createdAt: new Date(),
                updatedAt: new Date(),
            },
            {
                id: '3',
                formId: 'f1',
                key: 'level',
                type: EnumFormFieldType.single_choice,
                label: 'Level',
                helpText: null,
                required: true,
                options: ['Beginner', 'Intermediate', 'Advanced'],
                position: 3,
                createdAt: new Date(),
                updatedAt: new Date(),
            },
            {
                id: '4',
                formId: 'f1',
                key: 'interests',
                type: EnumFormFieldType.multiple_choice,
                label: 'Interests',
                helpText: null,
                required: false,
                options: ['AI', 'Web', 'Mobile'],
                position: 4,
                createdAt: new Date(),
                updatedAt: new Date(),
            },
            {
                id: '5',
                formId: 'f1',
                key: 'email',
                type: EnumFormFieldType.email,
                label: 'Email',
                helpText: null,
                required: true,
                options: null,
                position: 5,
                createdAt: new Date(),
                updatedAt: new Date(),
            },
            {
                id: '6',
                formId: 'f1',
                key: 'phone',
                type: EnumFormFieldType.phone,
                label: 'Phone Number',
                helpText: null,
                required: false,
                options: null,
                position: 6,
                createdAt: new Date(),
                updatedAt: new Date(),
            },
        ];

        const schema = schemaUtil.buildMcidSchema(fields);

        expect(schema.fields.client_ref).toEqual({
            type: 'string',
            required: true,
        });
        expect(schema.fields.discord_id).toEqual({
            type: 'string',
            label: 'Discord ID',
            required: true,
        });
        expect(schema.fields.bio).toEqual({
            type: 'text',
            label: 'Biography',
            required: false,
        });
        expect(schema.fields.level).toEqual({
            type: 'enum',
            label: 'Level',
            required: true,
            options: ['Beginner', 'Intermediate', 'Advanced'],
        });
        expect(schema.fields.interests).toEqual({
            type: 'multi_enum',
            label: 'Interests',
            required: false,
            options: ['AI', 'Web', 'Mobile'],
        });
        expect(schema.fields.email).toEqual({
            type: 'email',
            label: 'Email',
            required: true,
        });
        expect(schema.fields.phone).toEqual({
            type: 'phone',
            label: 'Phone Number',
            required: false,
        });
    });
});
