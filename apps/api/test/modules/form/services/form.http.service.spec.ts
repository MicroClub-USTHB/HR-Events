import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { FormDomain } from '@modules/form/domains/form.domain';
import { EnumFormFieldType } from '@modules/form/enums/form.field-type.enum';
import { EnumFormPurpose } from '@modules/form/enums/form.purpose.enum';
import { EnumFormStatus } from '@modules/form/enums/form.status.enum';
import type { IFormField } from '@modules/form/interfaces/form.field.interface';
import type { IFormWithFields } from '@modules/form/interfaces/form.interface';
import { FormHttpService } from '@modules/form/services/form.http.service';
import { FormUtil } from '@modules/form/utils/form.util';

describe('FormHttpService', () => {
    let service: FormHttpService;
    let formDomain: FormDomain;
    let formUtil: FormUtil;
    let paginationService: PaginationService;

    const mockForm: IFormWithFields = {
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
        fields: [],
    };

    const mockField: IFormField = {
        id: '44444444-4444-4444-4444-444444444444',
        formId: mockForm.id,
        key: 'discord_id',
        type: EnumFormFieldType.short_text,
        label: 'Discord ID',
        helpText: null,
        required: true,
        options: null,
        settings: null,
        position: 1,
        createdAt: new Date('2026-11-11T12:00:00.000Z'),
        updatedAt: new Date('2026-11-11T12:00:00.000Z'),
    };

    beforeEach(() => {
        formDomain = {
            getListOffsetByStaff: vi.fn().mockResolvedValue({
                data: [mockForm],
                total: 1,
            }),
            getOneById: vi.fn().mockResolvedValue(mockForm),
            create: vi.fn().mockResolvedValue(mockForm),
            update: vi.fn().mockResolvedValue(mockForm),
            archive: vi.fn().mockResolvedValue(mockForm),
            createField: vi.fn().mockResolvedValue(mockField),
            updateField: vi.fn().mockResolvedValue(mockField),
            deleteField: vi.fn().mockResolvedValue(true),
            reorderFields: vi.fn().mockResolvedValue([mockField]),
            open: vi.fn().mockResolvedValue({
                ...mockForm,
                status: EnumFormStatus.open,
            }),
            close: vi.fn().mockResolvedValue({
                ...mockForm,
                status: EnumFormStatus.closed,
            }),
            linkWebhook: vi.fn().mockResolvedValue(mockForm),
            syncWebhook: vi.fn().mockResolvedValue(mockForm),
        } as unknown as FormDomain;

        formUtil = new FormUtil();
        paginationService = new PaginationService();

        service = new FormHttpService(formDomain, formUtil, paginationService);
    });

    it('returns paginated forms with mapped DTOs', async () => {
        const result = await service.getListOffsetByStaff({
            eventId: mockForm.eventId,
            page: 1,
            pageSize: 20,
        });

        expect(result.data).toHaveLength(1);
        expect(result.data[0].id).toBe(mockForm.id);
        expect(result.total).toBe(1);
    });

    it('returns one form detail by ID', async () => {
        const result = await service.getOneById({ id: mockForm.id });
        expect(result.data.id).toBe(mockForm.id);
    });

    it('creates form and returns detail', async () => {
        const result = await service.create({
            eventId: mockForm.eventId,
            workflowId: mockForm.workflowId,
            purpose: EnumFormPurpose.registration,
            name: 'New Form',
            slug: 'new-form',
        });
        expect(result.data.id).toBe(mockForm.id);
    });

    it('reorders fields and returns mapped field DTOs', async () => {
        const result = await service.reorderFields(
            { id: mockForm.id },
            { fieldIds: [mockField.id] },
        );
        expect(result.data).toHaveLength(1);
        expect(result.data[0].id).toBe(mockField.id);
    });

    it('deletes field and returns success status', async () => {
        const result = await service.deleteField({ fieldId: mockField.id });
        expect(result.data.success).toBe(true);
    });
});
