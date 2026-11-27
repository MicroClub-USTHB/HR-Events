import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DatabaseService } from '@common/database/services/database.service';
import { McidResponseException } from '@common/mcid/exceptions/mcid.response.exception';
import { McidUnauthorizedException } from '@common/mcid/exceptions/mcid.unauthorized.exception';
import { McidUnavailableException } from '@common/mcid/exceptions/mcid.unavailable.exception';
import type { McidWebhookService } from '@common/mcid/services/mcid.webhook.service';
import type { SecretService } from '@common/secret/services/secret.service';
import type { EventDomain } from '@modules/event/domains/event.domain';
import { EventArchivedException } from '@modules/event/exceptions/event.archived.exception';
import { DatabaseUtil } from '@common/database/utils/database.util';
import { FormDomain } from '@modules/form/domains/form.domain';
import { EnumFormFieldType } from '@modules/form/enums/form.field-type.enum';
import { EnumFormPurpose } from '@modules/form/enums/form.purpose.enum';
import { EnumFormStatus } from '@modules/form/enums/form.status.enum';
import { FormArchivedException } from '@modules/form/exceptions/form.archived.exception';
import { FormClosedException } from '@modules/form/exceptions/form.closed.exception';
import { FormFieldNotFoundException } from '@modules/form/exceptions/form.field-not-found.exception';
import { FormFieldReorderInvalidException } from '@modules/form/exceptions/form.field-reorder-invalid.exception';
import { FormFieldTypeDisabledException } from '@modules/form/exceptions/form.field-type-disabled.exception';
import { FormInvalidFieldSetException } from '@modules/form/exceptions/form.invalid-field-set.exception';
import { FormInvalidStatusTransitionException } from '@modules/form/exceptions/form.invalid-status-transition.exception';
import { FormNotFoundException } from '@modules/form/exceptions/form.not-found.exception';
import { FormNotReadyToOpenException } from '@modules/form/exceptions/form.not-ready-to-open.exception';
import { FormSchemaLockedException } from '@modules/form/exceptions/form.schema-locked.exception';
import { FormSlugLockedException } from '@modules/form/exceptions/form.slug-locked.exception';
import { FormSlugTakenException } from '@modules/form/exceptions/form.slug-taken.exception';
import { FormWebhookSyncUnavailableException } from '@modules/form/exceptions/form.webhook-sync-unavailable.exception';
import { FormWorkflowEventMismatchException } from '@modules/form/exceptions/form.workflow-event-mismatch.exception';
import { FormWorkflowRequiredException } from '@modules/form/exceptions/form.workflow-required.exception';
import type { IFormField } from '@modules/form/interfaces/form.field.interface';
import type { IForm } from '@modules/form/interfaces/form.interface';
import type { FormFieldRepository } from '@modules/form/repositories/form.field.repository';
import type { FormRepository } from '@modules/form/repositories/form.repository';
import { FormMcidSchemaUtil } from '@modules/form/utils/form.mcid-schema.util';
import type { TeamDomain } from '@modules/team/domains/team.domain';
import type { WorkflowDomain } from '@modules/workflow/domains/workflow.domain';

describe('FormDomain', () => {
    const mockForm: IForm = {
        id: '11111111-1111-1111-1111-111111111111',
        eventId: '22222222-2222-2222-2222-222222222222',
        workflowId: '33333333-3333-3333-3333-333333333333',
        purpose: EnumFormPurpose.registration,
        name: 'Registration Form',
        description: 'Test description',
        slug: 'registration-form',
        status: EnumFormStatus.draft,
        webhookId: 'wh_123',
        webhookSecretEnc: 'iv:tag:cipher',
        webhookGoneAt: null,
        archivedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
    };

    const mockDiscordField: IFormField = {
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
        createdAt: new Date(),
        updatedAt: new Date(),
    };

    const formRepository = {
        findOneById: vi.fn(),
        findOneBySlug: vi.fn(),
        createInTx: vi.fn(),
        updateById: vi.fn(),
        findWithPaginationOffsetByStaff: vi.fn(),
    };

    const formFieldRepository = {
        findAllByFormId: vi.fn(),
        findOneById: vi.fn(),
        findOneByFormIdAndKey: vi.fn(),
        countByFormId: vi.fn(),
        create: vi.fn(),
        createInTx: vi.fn(),
        updateById: vi.fn(),
        deleteByIdInTx: vi.fn(),
        reorderInTx: vi.fn(),
    };

    const eventDomain = {
        getOneById: vi.fn(),
    };

    const workflowDomain = {
        getOneById: vi.fn(),
        getIntakeStage: vi.fn(),
        isDiscordIdRequired: vi.fn(),
        isParticipantWorkflow: vi.fn(),
    };
    const teamDomain = {
        getJoinableNames: vi.fn(),
    };

    const secretService = {
        encrypt: vi.fn(),
        decrypt: vi.fn(),
    };

    const mcidWebhookService = {
        createProjectWebhook: vi.fn(),
        updateProjectWebhook: vi.fn(),
    };

    const databaseService = {
        withTransaction: vi.fn(),
    };

    const formMcidSchemaUtil = new FormMcidSchemaUtil();

    const domain = new FormDomain(
        formRepository as unknown as FormRepository,
        formFieldRepository as unknown as FormFieldRepository,
        eventDomain as unknown as EventDomain,
        workflowDomain as unknown as WorkflowDomain,
        teamDomain as unknown as TeamDomain,
        secretService as unknown as SecretService,
        mcidWebhookService as unknown as McidWebhookService,
        databaseService as unknown as DatabaseService,
        formMcidSchemaUtil,
        new DatabaseUtil(),
    );

    beforeEach(() => {
        vi.clearAllMocks();

        formRepository.findOneById.mockResolvedValue(mockForm);
        formRepository.findOneBySlug.mockResolvedValue(null);
        formRepository.createInTx.mockResolvedValue(mockForm);
        formRepository.updateById.mockImplementation((_id, data) =>
            Promise.resolve({ ...mockForm, ...data }),
        );

        formFieldRepository.findAllByFormId.mockResolvedValue([
            mockDiscordField,
        ]);
        formFieldRepository.findOneById.mockResolvedValue(mockDiscordField);
        formFieldRepository.findOneByFormIdAndKey.mockResolvedValue(null);
        formFieldRepository.countByFormId.mockResolvedValue(1);
        formFieldRepository.create.mockImplementation(data =>
            Promise.resolve({ id: 'f2', ...data }),
        );
        formFieldRepository.createInTx.mockResolvedValue(mockDiscordField);
        formFieldRepository.updateById.mockImplementation((_id, data) =>
            Promise.resolve({ ...mockDiscordField, ...data }),
        );
        formFieldRepository.deleteByIdInTx.mockResolvedValue(true);
        formFieldRepository.reorderInTx.mockResolvedValue(undefined);

        eventDomain.getOneById.mockResolvedValue({
            id: mockForm.eventId,
            archivedAt: null,
        });
        workflowDomain.getOneById.mockResolvedValue({
            id: mockForm.workflowId,
            eventId: mockForm.eventId,
        });
        workflowDomain.getIntakeStage.mockResolvedValue({
            id: 'intake_stage_id',
        });
        workflowDomain.isDiscordIdRequired.mockResolvedValue(false);
        workflowDomain.isParticipantWorkflow.mockResolvedValue(true);
        teamDomain.getJoinableNames.mockResolvedValue([]);

        secretService.encrypt.mockReturnValue('iv:tag:cipher');
        secretService.decrypt.mockReturnValue('decrypted_secret');

        mcidWebhookService.createProjectWebhook.mockResolvedValue({
            id: 'wh_mcid_999',
            name: 'MCID Form',
            slug: 'mcid-form',
            signingSecret: 'fresh_secret',
        });

        databaseService.withTransaction.mockImplementation(cb =>
            cb(databaseService),
        );
    });

    describe('create', () => {
        it('throws FormWorkflowRequiredException if registration form has no workflowId', async () => {
            await expect(
                domain.create({
                    eventId: mockForm.eventId,
                    purpose: EnumFormPurpose.registration,
                    name: 'Test',
                    slug: 'test',
                }),
            ).rejects.toThrow(FormWorkflowRequiredException);
        });

        it('throws FormWorkflowEventMismatchException if workflow belongs to another event', async () => {
            workflowDomain.getOneById.mockResolvedValueOnce({
                id: 'w_other',
                eventId: 'different_event',
            });

            await expect(
                domain.create({
                    eventId: mockForm.eventId,
                    workflowId: 'w_other',
                    purpose: EnumFormPurpose.registration,
                    name: 'Test',
                    slug: 'test',
                }),
            ).rejects.toThrow(FormWorkflowEventMismatchException);
        });

        it('throws FormSlugTakenException if slug is already in use', async () => {
            formRepository.findOneBySlug.mockResolvedValueOnce(mockForm);

            await expect(
                domain.create({
                    eventId: mockForm.eventId,
                    workflowId: mockForm.workflowId,
                    purpose: EnumFormPurpose.registration,
                    name: 'Test',
                    slug: mockForm.slug,
                }),
            ).rejects.toThrow(FormSlugTakenException);
        });

        it('maps a concurrent slug unique violation to FormSlugTakenException', async () => {
            formRepository.createInTx.mockRejectedValueOnce(
                Object.assign(new Error('duplicate key'), { code: '23505' }),
            );

            await expect(
                domain.create({
                    eventId: mockForm.eventId,
                    workflowId: mockForm.workflowId,
                    purpose: EnumFormPurpose.registration,
                    name: 'Test',
                    slug: 'raced-slug',
                }),
            ).rejects.toThrow(FormSlugTakenException);
        });

        it('injects mandatory discord_id when workflow is for staff/participant', async () => {
            workflowDomain.isDiscordIdRequired.mockResolvedValueOnce(true);

            const result = await domain.create({
                eventId: mockForm.eventId,
                workflowId: mockForm.workflowId,
                purpose: EnumFormPurpose.registration,
                name: 'Test Form',
                slug: 'test-form',
            });

            expect(result.id).toBe(mockForm.id);
            expect(result.fields).toHaveLength(1);
            expect(result.fields[0].key).toBe('discord_id');
            expect(formFieldRepository.createInTx).toHaveBeenCalledWith(
                expect.anything(),
                expect.objectContaining({
                    key: 'discord_id',
                    required: true,
                }),
            );
        });
    });

    describe('update', () => {
        it('refuses a slug change once the form has been opened', async () => {
            formRepository.findOneById.mockResolvedValueOnce({
                ...mockForm,
                status: EnumFormStatus.closed,
            });

            await expect(
                domain.update(mockForm.id, { slug: 'new-slug' }),
            ).rejects.toThrow(FormSlugLockedException);
        });

        it('accepts the unchanged slug on an open form', async () => {
            formRepository.findOneById.mockResolvedValueOnce({
                ...mockForm,
                status: EnumFormStatus.open,
            });

            const updated = await domain.update(mockForm.id, {
                slug: mockForm.slug,
                name: 'Renamed',
            });

            expect(updated.name).toBe('Renamed');
        });

        it('allows a slug change on a draft form', async () => {
            const updated = await domain.update(mockForm.id, {
                slug: 'new-slug',
            });

            expect(updated.slug).toBe('new-slug');
        });

        it('throws FormArchivedException when updating an archived form', async () => {
            formRepository.findOneById.mockResolvedValueOnce({
                ...mockForm,
                archivedAt: new Date(),
            });

            await expect(
                domain.update(mockForm.id, { name: 'New name' }),
            ).rejects.toThrow(FormArchivedException);
        });

        it('throws FormSchemaLockedException when updating workflowId on non-draft form', async () => {
            formRepository.findOneById.mockResolvedValueOnce({
                ...mockForm,
                status: EnumFormStatus.open,
            });

            await expect(
                domain.update(mockForm.id, {
                    workflowId: '44444444-4444-4444-4444-444444444444',
                }),
            ).rejects.toThrow(FormSchemaLockedException);
        });

        it('allows changing workflow in draft and verifies discord_id requirement', async () => {
            const newWorkflowId = '55555555-5555-5555-5555-555555555555';
            workflowDomain.getOneById.mockResolvedValueOnce({
                id: newWorkflowId,
                eventId: mockForm.eventId,
            });
            workflowDomain.isDiscordIdRequired.mockResolvedValueOnce(true);
            formFieldRepository.findOneByFormIdAndKey.mockResolvedValueOnce(
                null,
            );

            const updated = await domain.update(mockForm.id, {
                workflowId: newWorkflowId,
            });

            expect(formFieldRepository.create).toHaveBeenCalledWith(
                expect.objectContaining({
                    key: 'discord_id',
                    required: true,
                }),
            );
            expect(updated).toBeDefined();
        });
    });

    describe('archived event', () => {
        // An archived event is read-only: no form write may reach the database.
        const writes: [string, () => Promise<unknown>][] = [
            ['update', () => domain.update(mockForm.id, { name: 'New name' })],
            ['archive', () => domain.archive(mockForm.id)],
            [
                'createField',
                () =>
                    domain.createField({
                        formId: mockForm.id,
                        key: 'motivation',
                        type: EnumFormFieldType.long_text,
                        label: 'Motivation',
                        required: false,
                    }),
            ],
            [
                'updateField',
                () =>
                    domain.updateField(mockDiscordField.id, {
                        label: 'Discord',
                    }),
            ],
            ['deleteField', () => domain.deleteField(mockDiscordField.id)],
            [
                'reorderFields',
                () => domain.reorderFields(mockForm.id, [mockDiscordField.id]),
            ],
            ['open', () => domain.open(mockForm.id)],
            ['close', () => domain.close(mockForm.id)],
            [
                'linkWebhook',
                () => domain.linkWebhook(mockForm.id, 'wh_1', 'secret'),
            ],
            ['syncWebhook', () => domain.syncWebhook(mockForm.id)],
        ];

        it.each(writes)(
            '%s throws EventArchivedException',
            async (_name, write) => {
                eventDomain.getOneById.mockResolvedValue({
                    id: mockForm.eventId,
                    archivedAt: new Date(),
                });

                await expect(write()).rejects.toThrow(EventArchivedException);
                expect(formRepository.updateById).not.toHaveBeenCalled();
                expect(formFieldRepository.create).not.toHaveBeenCalled();
                expect(formFieldRepository.updateById).not.toHaveBeenCalled();
                expect(databaseService.withTransaction).not.toHaveBeenCalled();
            },
        );
    });

    describe('archive', () => {
        it('archives a form idempotently', async () => {
            const archived = await domain.archive(mockForm.id);
            expect(formRepository.updateById).toHaveBeenCalledWith(
                mockForm.id,
                expect.objectContaining({ archivedAt: expect.any(Date) }),
            );
            expect(archived).toBeDefined();
        });
    });

    describe('fields', () => {
        it('throws FormFieldNotFoundException when updating a non-existent field', async () => {
            formFieldRepository.findOneById.mockResolvedValueOnce(null);

            await expect(
                domain.updateField('missing_id', { label: 'New Label' }),
            ).rejects.toThrow(FormFieldNotFoundException);
        });

        it('throws FormFieldNotFoundException when deleting a non-existent field', async () => {
            formFieldRepository.findOneById.mockResolvedValueOnce(null);

            await expect(domain.deleteField('missing_id')).rejects.toThrow(
                FormFieldNotFoundException,
            );
        });

        it('throws FormSchemaLockedException when creating field on open form', async () => {
            formRepository.findOneById.mockResolvedValueOnce({
                ...mockForm,
                status: EnumFormStatus.open,
            });

            await expect(
                domain.createField({
                    formId: mockForm.id,
                    key: 'bio',
                    type: EnumFormFieldType.short_text,
                    label: 'Bio',
                    required: false,
                }),
            ).rejects.toThrow(FormSchemaLockedException);
        });

        it('throws FormSchemaLockedException when deleting field on open form', async () => {
            formRepository.findOneById.mockResolvedValueOnce({
                ...mockForm,
                status: EnumFormStatus.open,
            });

            await expect(
                domain.deleteField(mockDiscordField.id),
            ).rejects.toThrow(FormSchemaLockedException);
        });

        it('throws FormSchemaLockedException when making optional field required on open form', async () => {
            formFieldRepository.findOneById.mockResolvedValueOnce({
                ...mockDiscordField,
                key: 'bio',
                required: false,
            });
            formRepository.findOneById.mockResolvedValueOnce({
                ...mockForm,
                status: EnumFormStatus.open,
            });

            await expect(
                domain.updateField(mockDiscordField.id, { required: true }),
            ).rejects.toThrow(FormSchemaLockedException);
        });

        it('throws FormSchemaLockedException when creating field on closed form', async () => {
            formRepository.findOneById.mockResolvedValueOnce({
                ...mockForm,
                status: EnumFormStatus.closed,
            });

            await expect(
                domain.createField({
                    formId: mockForm.id,
                    key: 'bio',
                    type: EnumFormFieldType.short_text,
                    label: 'Bio',
                    required: false,
                }),
            ).rejects.toThrow(FormSchemaLockedException);
        });

        it('throws FormSchemaLockedException when deleting field on closed form', async () => {
            formFieldRepository.findOneById.mockResolvedValueOnce({
                ...mockDiscordField,
                id: 'f2',
                key: 'bio',
            });
            formRepository.findOneById.mockResolvedValueOnce({
                ...mockForm,
                status: EnumFormStatus.closed,
            });

            await expect(domain.deleteField('f2')).rejects.toThrow(
                FormSchemaLockedException,
            );
        });

        it('throws FormSchemaLockedException when changing choice options once opened', async () => {
            formFieldRepository.findOneById.mockResolvedValueOnce({
                ...mockDiscordField,
                key: 'level',
                type: EnumFormFieldType.single_choice,
                options: ['A', 'B'],
            });
            formRepository.findOneById.mockResolvedValueOnce({
                ...mockForm,
                status: EnumFormStatus.closed,
            });

            await expect(
                domain.updateField(mockDiscordField.id, {
                    options: ['A', 'B', 'C'],
                }),
            ).rejects.toThrow(FormSchemaLockedException);
        });

        it('allows a label change on an open form', async () => {
            formRepository.findOneById.mockResolvedValueOnce({
                ...mockForm,
                status: EnumFormStatus.open,
            });

            const updated = await domain.updateField(mockDiscordField.id, {
                label: 'Your Discord',
            });

            expect(updated.label).toBe('Your Discord');
        });

        it('refuses the reserved client_ref key', async () => {
            await expect(
                domain.createField({
                    formId: mockForm.id,
                    key: 'client_ref',
                    type: EnumFormFieldType.short_text,
                    label: 'Ref',
                    required: false,
                }),
            ).rejects.toThrow(FormInvalidFieldSetException);
        });

        it('re-compacts positions without the deleted field', async () => {
            const bio = {
                ...mockDiscordField,
                id: 'f2',
                key: 'bio',
                position: 2,
            };
            const team = {
                ...mockDiscordField,
                id: 'f3',
                key: 'team',
                position: 3,
            };
            formFieldRepository.findOneById.mockResolvedValueOnce(bio);
            formFieldRepository.findAllByFormId.mockResolvedValueOnce([
                mockDiscordField,
                bio,
                team,
            ]);

            await domain.deleteField('f2');

            expect(formFieldRepository.reorderInTx).toHaveBeenCalledWith(
                expect.anything(),
                [
                    { id: mockDiscordField.id, position: 1 },
                    { id: 'f3', position: 2 },
                ],
            );
        });

        it('throws FormFieldTypeDisabledException when adding file type', async () => {
            await expect(
                domain.createField({
                    formId: mockForm.id,
                    key: 'cv',
                    type: EnumFormFieldType.file,
                    label: 'CV',
                    required: false,
                }),
            ).rejects.toThrow(FormFieldTypeDisabledException);
        });

        it('throws FormInvalidFieldSetException when adding duplicate key or reserved key', async () => {
            await expect(
                domain.createField({
                    formId: mockForm.id,
                    key: 'discord_id',
                    type: EnumFormFieldType.short_text,
                    label: 'Discord',
                    required: true,
                }),
            ).rejects.toThrow(FormInvalidFieldSetException);
        });

        it('throws FormInvalidFieldSetException when choice field has fewer than 2 options', async () => {
            await expect(
                domain.createField({
                    formId: mockForm.id,
                    key: 'color',
                    type: EnumFormFieldType.single_choice,
                    label: 'Color',
                    required: true,
                    options: ['Red'],
                }),
            ).rejects.toThrow(FormInvalidFieldSetException);
        });

        it('throws FormInvalidFieldSetException when trying to delete discord_id', async () => {
            await expect(
                domain.deleteField(mockDiscordField.id),
            ).rejects.toThrow(FormInvalidFieldSetException);
        });

        it('throws FormInvalidFieldSetException when making mandatory discord_id optional', async () => {
            workflowDomain.isDiscordIdRequired.mockResolvedValueOnce(true);

            await expect(
                domain.updateField(mockDiscordField.id, { required: false }),
            ).rejects.toThrow(FormInvalidFieldSetException);
        });

        it('throws FormFieldReorderInvalidException when reorder list does not match fields', async () => {
            await expect(
                domain.reorderFields(mockForm.id, ['wrong_id']),
            ).rejects.toThrow(FormFieldReorderInvalidException);
        });
    });

    describe('open and close', () => {
        it('throws FormArchivedException when opening an archived form', async () => {
            formRepository.findOneById.mockResolvedValueOnce({
                ...mockForm,
                archivedAt: new Date(),
            });

            await expect(domain.open(mockForm.id)).rejects.toThrow(
                FormArchivedException,
            );
        });

        it('creates the MCID webhook itself when the form has none, then opens', async () => {
            formRepository.findOneById.mockResolvedValue({
                ...mockForm,
                webhookId: null,
                webhookSecretEnc: null,
            });

            const opened = await domain.open(mockForm.id);

            expect(
                mcidWebhookService.createProjectWebhook,
            ).toHaveBeenCalledWith(
                expect.objectContaining({
                    name: mockForm.name,
                    slug: mockForm.slug,
                }),
            );
            expect(opened.status).toBe(EnumFormStatus.open);
        });

        it('creates a new webhook when the old one is marked gone', async () => {
            formRepository.findOneById.mockResolvedValue({
                ...mockForm,
                webhookGoneAt: new Date(),
            });

            await domain.open(mockForm.id);

            expect(
                mcidWebhookService.createProjectWebhook,
            ).toHaveBeenCalledTimes(1);
        });

        it('keeps the webhook it already has when opening', async () => {
            await domain.open(mockForm.id);

            expect(
                mcidWebhookService.createProjectWebhook,
            ).not.toHaveBeenCalled();
        });

        it('creates no webhook for a form that is not ready to open', async () => {
            formRepository.findOneById.mockResolvedValue({
                ...mockForm,
                webhookId: null,
                webhookSecretEnc: null,
            });
            formFieldRepository.findAllByFormId.mockResolvedValue([]);

            await expect(domain.open(mockForm.id)).rejects.toThrow(
                FormNotReadyToOpenException,
            );
            expect(
                mcidWebhookService.createProjectWebhook,
            ).not.toHaveBeenCalled();
        });

        it('stays a draft when MCID cannot create the webhook', async () => {
            formRepository.findOneById.mockResolvedValue({
                ...mockForm,
                webhookId: null,
                webhookSecretEnc: null,
            });
            mcidWebhookService.createProjectWebhook.mockRejectedValue(
                new McidUnavailableException(),
            );

            await expect(domain.open(mockForm.id)).rejects.toThrow(
                McidUnavailableException,
            );
            expect(formRepository.updateById).not.toHaveBeenCalledWith(
                mockForm.id,
                expect.objectContaining({ status: EnumFormStatus.open }),
            );
        });

        it('throws FormNotReadyToOpenException when form has no fields', async () => {
            formFieldRepository.findAllByFormId.mockResolvedValueOnce([]);

            await expect(domain.open(mockForm.id)).rejects.toThrow(
                FormNotReadyToOpenException,
            );
        });

        it('opens form successfully when ready', async () => {
            const opened = await domain.open(mockForm.id);
            expect(opened.status).toBe(EnumFormStatus.open);
        });

        it('re-opens closed form successfully after revalidating requirements', async () => {
            formRepository.findOneById.mockResolvedValueOnce({
                ...mockForm,
                status: EnumFormStatus.closed,
            });

            const opened = await domain.open(mockForm.id);
            expect(opened.status).toBe(EnumFormStatus.open);
        });

        it('throws FormInvalidStatusTransitionException when closing draft form', async () => {
            await expect(domain.close(mockForm.id)).rejects.toThrow(
                FormInvalidStatusTransitionException,
            );
        });

        it('closes open form successfully', async () => {
            formRepository.findOneById.mockResolvedValueOnce({
                ...mockForm,
                status: EnumFormStatus.open,
            });

            const closed = await domain.close(mockForm.id);
            expect(closed.status).toBe(EnumFormStatus.closed);
        });
    });

    describe('webhook linking & sync', () => {
        it('encrypts secret and links webhook manually', async () => {
            await domain.linkWebhook(
                mockForm.id,
                'wh_manual_1',
                'super_secret',
            );
            expect(secretService.encrypt).toHaveBeenCalledWith('super_secret');
            expect(formRepository.updateById).toHaveBeenCalledWith(
                mockForm.id,
                expect.objectContaining({
                    webhookId: 'wh_manual_1',
                    webhookSecretEnc: 'iv:tag:cipher',
                }),
            );
        });

        const withoutWebhook = () =>
            formRepository.findOneById.mockResolvedValueOnce({
                ...mockForm,
                webhookId: null,
            });

        it('creates webhook via McidWebhookService and stores encrypted secret on sync', async () => {
            withoutWebhook();
            await domain.syncWebhook(mockForm.id);
            expect(
                mcidWebhookService.createProjectWebhook,
            ).toHaveBeenCalledWith(
                expect.objectContaining({
                    name: mockForm.name,
                    slug: mockForm.slug,
                }),
            );
            expect(secretService.encrypt).toHaveBeenCalledWith('fresh_secret');
            expect(formRepository.updateById).toHaveBeenCalledWith(
                mockForm.id,
                expect.objectContaining({
                    webhookId: 'wh_mcid_999',
                    webhookSecretEnc: 'iv:tag:cipher',
                }),
            );
        });

        it('updates the linked webhook on a second sync and keeps its id and secret', async () => {
            const result = await domain.syncWebhook(mockForm.id);

            expect(
                mcidWebhookService.updateProjectWebhook,
            ).toHaveBeenCalledWith(
                'wh_123',
                expect.objectContaining({ name: mockForm.name }),
            );
            expect(
                mcidWebhookService.createProjectWebhook,
            ).not.toHaveBeenCalled();
            expect(formRepository.updateById).not.toHaveBeenCalled();
            expect(result).toBe(mockForm);
        });

        it('creates a new webhook when MCID no longer has the linked one (404)', async () => {
            mcidWebhookService.updateProjectWebhook.mockRejectedValueOnce(
                new McidResponseException(404),
            );

            await domain.syncWebhook(mockForm.id);

            expect(mcidWebhookService.createProjectWebhook).toHaveBeenCalled();
            expect(formRepository.updateById).toHaveBeenCalledWith(
                mockForm.id,
                expect.objectContaining({ webhookId: 'wh_mcid_999' }),
            );
        });

        it('creates a new webhook when the linked one is gone (410)', async () => {
            formRepository.findOneById.mockResolvedValueOnce({
                ...mockForm,
                webhookGoneAt: new Date(),
            });

            await domain.syncWebhook(mockForm.id);

            expect(
                mcidWebhookService.updateProjectWebhook,
            ).not.toHaveBeenCalled();
            expect(mcidWebhookService.createProjectWebhook).toHaveBeenCalled();
        });

        it('explains a slug MCID already uses (409)', async () => {
            withoutWebhook();
            mcidWebhookService.createProjectWebhook.mockRejectedValueOnce(
                new McidResponseException(409, 'Slug already used in project'),
            );

            await expect(domain.syncWebhook(mockForm.id)).rejects.toThrow(
                `MCID already has a webhook with the link "${mockForm.slug}"`,
            );
            expect(formRepository.updateById).not.toHaveBeenCalled();
        });

        it('explains a schema MCID refuses (422)', async () => {
            mcidWebhookService.updateProjectWebhook.mockRejectedValueOnce(
                new McidResponseException(422, 'Unknown field type'),
            );

            await expect(domain.syncWebhook(mockForm.id)).rejects.toThrow(
                /refused the form's fields/,
            );
        });

        it('answers 409 while MCID cannot create project webhooks (404)', async () => {
            withoutWebhook();
            mcidWebhookService.createProjectWebhook.mockRejectedValueOnce(
                new McidResponseException(404),
            );

            await expect(domain.syncWebhook(mockForm.id)).rejects.toThrow(
                FormWebhookSyncUnavailableException,
            );
            expect(formRepository.updateById).not.toHaveBeenCalled();
        });

        it('maps MCID 400 Bad Request to FormWebhookSyncUnavailableException with MCID message', async () => {
            withoutWebhook();
            mcidWebhookService.createProjectWebhook.mockRejectedValueOnce(
                new McidResponseException(
                    400,
                    'Missing serverId query parameter',
                ),
            );

            await expect(domain.syncWebhook(mockForm.id)).rejects.toThrow(
                /refused the webhook request \(Missing serverId query parameter\)/,
            );
            expect(formRepository.updateById).not.toHaveBeenCalled();
        });

        it('maps MCID 401/403 to FormWebhookSyncUnavailableException mentioning scope', async () => {
            withoutWebhook();
            mcidWebhookService.createProjectWebhook.mockRejectedValueOnce(
                new McidUnauthorizedException(),
            );

            await expect(domain.syncWebhook(mockForm.id)).rejects.toThrow(
                /manage_inbound_webhooks scope/,
            );
            expect(formRepository.updateById).not.toHaveBeenCalled();
        });

        it('throws McidUnavailableException when MCID is unreachable during sync', async () => {
            withoutWebhook();
            mcidWebhookService.createProjectWebhook.mockRejectedValueOnce(
                new McidUnavailableException(),
            );

            await expect(domain.syncWebhook(mockForm.id)).rejects.toThrow(
                McidUnavailableException,
            );
        });

        it('marks webhook gone and records timestamp', async () => {
            await domain.markWebhookGone(mockForm.id);
            expect(formRepository.updateById).toHaveBeenCalledWith(
                mockForm.id,
                expect.objectContaining({
                    webhookGoneAt: expect.any(Date),
                }),
            );
        });

        it('keeps the first 410 time when the webhook is already marked gone', async () => {
            const firstGoneAt = new Date('2026-11-01T10:00:00.000Z');
            formRepository.findOneById.mockResolvedValueOnce({
                ...mockForm,
                webhookGoneAt: firstGoneAt,
            });

            const result = await domain.markWebhookGone(mockForm.id);

            expect(result.webhookGoneAt).toBe(firstGoneAt);
            expect(formRepository.updateById).not.toHaveBeenCalled();
        });
    });

    describe('getPublicDefinition & getOpenFormBySlug', () => {
        it('throws FormNotFoundException if slug does not exist', async () => {
            formRepository.findOneBySlug.mockResolvedValueOnce(null);

            await expect(
                domain.getPublicDefinition('unknown-slug'),
            ).rejects.toThrow(FormNotFoundException);
        });

        it('throws FormNotFoundException if form is draft', async () => {
            formRepository.findOneBySlug.mockResolvedValueOnce({
                ...mockForm,
                status: EnumFormStatus.draft,
            });

            await expect(
                domain.getPublicDefinition(mockForm.slug),
            ).rejects.toThrow(FormNotFoundException);
        });

        it('throws FormNotFoundException if form is archived', async () => {
            formRepository.findOneBySlug.mockResolvedValueOnce({
                ...mockForm,
                archivedAt: new Date(),
            });

            await expect(
                domain.getPublicDefinition(mockForm.slug),
            ).rejects.toThrow(FormNotFoundException);
        });

        it('throws FormClosedException (410) if form is closed', async () => {
            formRepository.findOneBySlug.mockResolvedValueOnce({
                ...mockForm,
                status: EnumFormStatus.closed,
            });

            await expect(
                domain.getPublicDefinition(mockForm.slug),
            ).rejects.toThrow(FormClosedException);
        });

        it('returns public form definition with fields sorted by position when open', async () => {
            formRepository.findOneBySlug.mockResolvedValueOnce({
                ...mockForm,
                status: EnumFormStatus.open,
            });
            formFieldRepository.findAllByFormId.mockResolvedValueOnce([
                {
                    ...mockDiscordField,
                    position: 2,
                    key: 'field_b',
                },
                {
                    ...mockDiscordField,
                    position: 1,
                    key: 'field_a',
                },
            ]);

            const result = await domain.getPublicDefinition(mockForm.slug);

            expect(result).toEqual({
                id: mockForm.id,
                slug: mockForm.slug,
                name: mockForm.name,
                description: mockForm.description,
                fields: [
                    {
                        id: mockDiscordField.id,
                        key: 'field_a',
                        type: mockDiscordField.type,
                        label: mockDiscordField.label,
                        helpText: mockDiscordField.helpText,
                        required: mockDiscordField.required,
                        options: mockDiscordField.options,
                        settings: null,
                        position: 1,
                    },
                    {
                        id: mockDiscordField.id,
                        key: 'field_b',
                        type: mockDiscordField.type,
                        label: mockDiscordField.label,
                        helpText: mockDiscordField.helpText,
                        required: mockDiscordField.required,
                        options: mockDiscordField.options,
                        settings: null,
                        position: 2,
                    },
                ],
            });
        });

        it('getOpenFormBySlug returns open form entity with fields', async () => {
            const openForm = { ...mockForm, status: EnumFormStatus.open };
            formRepository.findOneBySlug.mockResolvedValueOnce(openForm);
            formFieldRepository.findAllByFormId.mockResolvedValueOnce([
                mockDiscordField,
            ]);

            const result = await domain.getOpenFormBySlug(mockForm.slug);
            expect(result).toEqual({ ...openForm, fields: [mockDiscordField] });
        });
    });

    describe('team field', () => {
        const teamField: IFormField = {
            ...mockDiscordField,
            id: '55555555-5555-5555-5555-555555555555',
            key: 'team',
            type: EnumFormFieldType.team,
            label: 'Team',
            required: false,
            position: 2,
        };
        const createTeamField = () =>
            domain.createField({
                formId: mockForm.id,
                key: 'team',
                type: EnumFormFieldType.team,
                label: 'Team',
                required: false,
            });

        it('is added to a registration form for participants', async () => {
            const created = await createTeamField();

            expect(created.type).toBe(EnumFormFieldType.team);
            expect(created.options).toBeNull();
        });

        it('is refused when the workflow is not for participants', async () => {
            workflowDomain.isParticipantWorkflow.mockResolvedValueOnce(false);

            await expect(createTeamField()).rejects.toThrow(
                FormInvalidFieldSetException,
            );
        });

        it('is refused on a form that is not for registration', async () => {
            formRepository.findOneById.mockResolvedValueOnce({
                ...mockForm,
                purpose: EnumFormPurpose.other,
            });

            await expect(createTeamField()).rejects.toThrow(
                FormInvalidFieldSetException,
            );
        });

        it('is refused when the form already has one', async () => {
            formFieldRepository.findAllByFormId.mockResolvedValueOnce([
                mockDiscordField,
                teamField,
            ]);

            await expect(createTeamField()).rejects.toThrow(
                FormInvalidFieldSetException,
            );
        });

        it('takes no options', async () => {
            await expect(
                domain.createField({
                    formId: mockForm.id,
                    key: 'team',
                    type: EnumFormFieldType.team,
                    label: 'Team',
                    required: false,
                    options: ['Alpha', 'Beta'],
                }),
            ).rejects.toThrow(FormInvalidFieldSetException);
        });

        it('stops the form opening once its workflow is no longer for participants', async () => {
            formFieldRepository.findAllByFormId.mockResolvedValueOnce([
                mockDiscordField,
                teamField,
            ]);
            workflowDomain.isParticipantWorkflow.mockResolvedValueOnce(false);

            await expect(domain.open(mockForm.id)).rejects.toThrow(
                FormNotReadyToOpenException,
            );
        });

        it("offers the event's joinable teams on the public form", async () => {
            formRepository.findOneBySlug.mockResolvedValueOnce({
                ...mockForm,
                status: EnumFormStatus.open,
            });
            formFieldRepository.findAllByFormId.mockResolvedValueOnce([
                mockDiscordField,
                teamField,
            ]);
            teamDomain.getJoinableNames.mockResolvedValueOnce([
                'Alpha',
                'Beta',
            ]);

            const definition = await domain.getPublicDefinition(mockForm.slug);

            expect(teamDomain.getJoinableNames).toHaveBeenCalledWith(
                mockForm.eventId,
            );
            expect(definition.fields.map(f => f.options)).toEqual([
                null,
                ['Alpha', 'Beta'],
            ]);
        });
    });

    describe('field settings', () => {
        const create = (
            type: EnumFormFieldType,
            settings: Record<string, unknown> | null,
        ) =>
            domain.createField({
                formId: mockForm.id,
                key: 'answer',
                type,
                label: 'Answer',
                required: false,
                settings: settings as never,
            });

        beforeEach(() => {
            formFieldRepository.findOneByFormIdAndKey.mockResolvedValue(null);
            formFieldRepository.countByFormId.mockResolvedValue(1);
            formFieldRepository.create.mockImplementation(
                (data: Record<string, unknown>) => Promise.resolve(data),
            );
        });

        it('stores the constraints of a number field', async () => {
            await create(EnumFormFieldType.number, { min: 1, max: 5 });

            expect(formFieldRepository.create).toHaveBeenCalledWith(
                expect.objectContaining({ settings: { min: 1, max: 5 } }),
            );
        });

        it('stores no settings when none are given', async () => {
            await create(EnumFormFieldType.number, {});

            expect(formFieldRepository.create).toHaveBeenCalledWith(
                expect.objectContaining({ settings: null }),
            );
        });

        it.each([
            [EnumFormFieldType.email, { min: 1 }],
            [EnumFormFieldType.number, { minLength: 2 }],
            [EnumFormFieldType.date, { integer: true }],
            [EnumFormFieldType.short_text, { min: 1 }],
        ])(
            'refuses a constraint that does not fit a %s field',
            async (type, settings) => {
                await expect(create(type, settings)).rejects.toThrow(
                    FormInvalidFieldSetException,
                );
            },
        );

        it('refuses a minimum above the maximum', async () => {
            await expect(
                create(EnumFormFieldType.number, { min: 9, max: 1 }),
            ).rejects.toThrow(FormInvalidFieldSetException);
            await expect(
                create(EnumFormFieldType.date, {
                    min: '2026-12-31',
                    max: '2026-01-01',
                }),
            ).rejects.toThrow(FormInvalidFieldSetException);
            await expect(
                create(EnumFormFieldType.short_text, {
                    minLength: 9,
                    maxLength: 3,
                }),
            ).rejects.toThrow(FormInvalidFieldSetException);
        });

        it('refuses bounds of the wrong kind', async () => {
            await expect(
                create(EnumFormFieldType.number, { min: '1' }),
            ).rejects.toThrow(FormInvalidFieldSetException);
            await expect(
                create(EnumFormFieldType.date, { min: 5 }),
            ).rejects.toThrow(FormInvalidFieldSetException);
        });

        it('refuses a maximum length above the platform limit', async () => {
            await expect(
                create(EnumFormFieldType.short_text, { maxLength: 300 }),
            ).rejects.toThrow(FormInvalidFieldSetException);
        });

        it('locks the settings of an opened form like its options', async () => {
            formFieldRepository.findOneById.mockResolvedValueOnce({
                id: 'f',
                formId: mockForm.id,
                key: 'answer',
                type: EnumFormFieldType.number,
                label: 'Answer',
                helpText: null,
                required: false,
                options: null,
                settings: null,
                position: 1,
                createdAt: new Date(),
                updatedAt: new Date(),
            });
            formRepository.findOneById.mockResolvedValueOnce({
                ...mockForm,
                status: EnumFormStatus.open,
            });

            await expect(
                domain.updateField('f', { settings: { min: 1 } }),
            ).rejects.toThrow(FormSchemaLockedException);
        });
    });
});
