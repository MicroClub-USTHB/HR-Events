import { EnumFormFieldType } from '@modules/form/enums/form.field-type.enum';
import { EnumFormPurpose } from '@modules/form/enums/form.purpose.enum';
import { EnumFormStatus } from '@modules/form/enums/form.status.enum';
import type { IFormField } from '@modules/form/interfaces/form.field.interface';
import type { IForm } from '@modules/form/interfaces/form.interface';
import { FormUtil } from '@modules/form/utils/form.util';

describe('FormUtil', () => {
    const util = new FormUtil();

    const sampleForm: IForm = {
        id: '11111111-1111-1111-1111-111111111111',
        eventId: '22222222-2222-2222-2222-222222222222',
        workflowId: '33333333-3333-3333-3333-333333333333',
        purpose: EnumFormPurpose.registration,
        name: 'Registration Form',
        description: 'Test description',
        slug: 'registration-form',
        status: EnumFormStatus.draft,
        webhookId: 'wh_123',
        webhookSecretEnc: 'enc_secret',
        webhookGoneAt: null,
        archivedAt: null,
        createdAt: new Date('2026-11-11T12:00:00.000Z'),
        updatedAt: new Date('2026-11-11T12:00:00.000Z'),
    };

    const sampleField: IFormField = {
        id: '44444444-4444-4444-4444-444444444444',
        formId: sampleForm.id,
        key: 'discord_id',
        type: EnumFormFieldType.short_text,
        label: 'Discord ID',
        helpText: 'Your Discord handle',
        required: true,
        options: null,
        settings: null,
        position: 1,
        createdAt: new Date('2026-11-11T12:00:00.000Z'),
        updatedAt: new Date('2026-11-11T12:00:00.000Z'),
    };

    it('maps form to FormDto and flags webhookLinked accurately', () => {
        const dto = util.mapDto(sampleForm);
        expect(dto).toEqual({
            id: sampleForm.id,
            eventId: sampleForm.eventId,
            workflowId: sampleForm.workflowId,
            purpose: sampleForm.purpose,
            name: sampleForm.name,
            description: sampleForm.description,
            slug: sampleForm.slug,
            status: sampleForm.status,
            webhookLinked: true,
            webhookGoneAt: null,
            archivedAt: null,
            createdAt: '2026-11-11T12:00:00.000Z',
            updatedAt: '2026-11-11T12:00:00.000Z',
        });
        expect(
            (dto as unknown as Record<string, unknown>).webhookSecretEnc,
        ).toBeUndefined();
    });

    it('flags webhookLinked false if secret is null or missing', () => {
        const dto = util.mapDto({
            ...sampleForm,
            webhookId: 'wh_123',
            webhookSecretEnc: null,
        });
        expect(dto.webhookLinked).toBe(false);
    });

    it('maps form field to FormFieldDto', () => {
        const dto = util.mapFieldDto(sampleField);
        expect(dto).toEqual({
            id: sampleField.id,
            formId: sampleField.formId,
            key: sampleField.key,
            type: sampleField.type,
            label: sampleField.label,
            helpText: sampleField.helpText,
            required: sampleField.required,
            options: null,
            settings: null,
            position: 1,
            createdAt: '2026-11-11T12:00:00.000Z',
            updatedAt: '2026-11-11T12:00:00.000Z',
        });
    });

    it('maps form detail with fields', () => {
        const detail = util.mapDetailDto(sampleForm, [sampleField]);
        expect(detail.id).toBe(sampleForm.id);
        expect(detail.fields).toHaveLength(1);
        expect(detail.fields[0].key).toBe('discord_id');
    });
});
