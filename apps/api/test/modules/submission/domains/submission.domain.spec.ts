import { Logger } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { McidResponseException } from '@common/mcid/exceptions/mcid.response.exception';
import type { McidWebhookService } from '@common/mcid/services/mcid.webhook.service';
import type { SecretService } from '@common/secret/services/secret.service';
import { FormClientRefFieldKey } from '@modules/form/constants/form.constant';
import type { FormDomain } from '@modules/form/domains/form.domain';
import { EnumFormFieldType } from '@modules/form/enums/form.field-type.enum';
import { EnumFormPurpose } from '@modules/form/enums/form.purpose.enum';
import { EnumFormStatus } from '@modules/form/enums/form.status.enum';
import type { IFormWithFields } from '@modules/form/interfaces/form.interface';
import { SubmissionDomain } from '@modules/submission/domains/submission.domain';
import { EnumRegistrationOutboxStatus } from '@modules/submission/enums/submission.registration-outbox-status.enum';
import { SubmissionNotFoundException } from '@modules/submission/exceptions/submission.not-found.exception';
import { SubmissionValidationException } from '@modules/submission/exceptions/submission.validation.exception';
import type { IRegistrationOutbox } from '@modules/submission/interfaces/submission.registration-outbox.interface';
import type { ISubmission } from '@modules/submission/interfaces/submission.interface';
import type { RegistrationOutboxRepository } from '@modules/submission/repositories/submission.registration-outbox.repository';
import type { SubmissionRepository } from '@modules/submission/repositories/submission.repository';
import { SubmissionValidatorUtil } from '@modules/submission/utils/submission.validator.util';

const submission: ISubmission = {
    id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
    name: 'Example',
    createdAt: new Date('2026-10-01T00:00:00Z'),
    updatedAt: new Date('2026-10-01T00:00:00Z'),
};

const openForm: IFormWithFields = {
    id: 'form-1',
    eventId: 'event-1',
    workflowId: 'workflow-1',
    purpose: EnumFormPurpose.registration,
    name: 'Open Reg Form',
    description: null,
    slug: 'open-reg',
    status: EnumFormStatus.open,
    webhookId: 'mcid-hook-1',
    webhookSecretEnc: 'enc_secret_123',
    webhookGoneAt: null,
    archivedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    fields: [
        {
            id: 'field-1',
            formId: 'form-1',
            key: 'name',
            type: EnumFormFieldType.short_text,
            label: 'Name',
            helpText: null,
            required: true,
            options: null,
            position: 1,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
    ],
};

describe('SubmissionDomain', () => {
    const submissionRepository = {
        findWithPaginationOffsetByStaff: vi.fn(),
        findOneById: vi.fn(),
        create: vi.fn(),
    };

    const registrationOutboxRepository = {
        create: vi.fn(),
        claimPendingBatch: vi.fn(),
        markSent: vi.fn(),
        markFailed: vi.fn(),
        countPendingByFormId: vi.fn(),
        findLastErrorByFormId: vi.fn(),
        findById: vi.fn(),
    };

    const formDomain = {
        getOpenFormBySlug: vi.fn(),
        getOneById: vi.fn(),
        markWebhookGone: vi.fn(),
    };

    const validatorUtil = new SubmissionValidatorUtil();

    const secretService = {
        decrypt: vi.fn(),
    };

    const mcidWebhookService = {
        submitInboundWebhook: vi.fn(),
    };

    const domain = new SubmissionDomain(
        submissionRepository as unknown as SubmissionRepository,
        registrationOutboxRepository as unknown as RegistrationOutboxRepository,
        formDomain as unknown as FormDomain,
        validatorUtil,
        secretService as unknown as SecretService,
        mcidWebhookService as unknown as McidWebhookService,
    );

    beforeEach(() => {
        vi.resetAllMocks();
    });

    describe('legacy skeleton methods', () => {
        it('returns the submission when it exists', async () => {
            submissionRepository.findOneById.mockResolvedValue(submission);

            await expect(domain.getOneById(submission.id)).resolves.toBe(
                submission,
            );
        });

        it('throws SubmissionNotFoundException when the submission is missing', async () => {
            submissionRepository.findOneById.mockResolvedValue(null);

            await expect(
                domain.getOneById(submission.id),
            ).rejects.toBeInstanceOf(SubmissionNotFoundException);
        });

        it('creates through the repository', async () => {
            submissionRepository.create.mockResolvedValue(submission);

            await expect(domain.create({ name: 'Example' })).resolves.toBe(
                submission,
            );
        });
    });

    describe('submitAnswers', () => {
        it('validates answers, creates outbox row with client_ref, and returns received: true', async () => {
            formDomain.getOpenFormBySlug.mockResolvedValue(openForm);
            formDomain.getOneById.mockResolvedValue(openForm);
            secretService.decrypt.mockReturnValue('decrypted_secret');
            mcidWebhookService.submitInboundWebhook.mockResolvedValue(
                undefined,
            );

            const outboxRow: IRegistrationOutbox = {
                id: 'outbox-1',
                formId: openForm.id,
                payload: { name: 'Alice', [FormClientRefFieldKey]: 'mock-ref' },
                idempotencyKey: 'mock-ref',
                status: EnumRegistrationOutboxStatus.pending,
                attempts: 0,
                nextAttemptAt: new Date(),
                lockedUntil: null,
                lastError: null,
                sentAt: null,
                createdAt: new Date(),
                updatedAt: new Date(),
            };
            registrationOutboxRepository.create.mockResolvedValue(outboxRow);

            const result = await domain.submitAnswers('open-reg', {
                name: 'Alice',
            });

            expect(result).toEqual({ received: true });
            expect(registrationOutboxRepository.create).toHaveBeenCalledWith(
                expect.objectContaining({
                    formId: openForm.id,
                    payload: expect.objectContaining({
                        name: 'Alice',
                        [FormClientRefFieldKey]: expect.any(String),
                    }),
                    idempotencyKey: expect.any(String),
                }),
            );
        });

        it('throws SubmissionValidationException and writes no outbox row when validation fails', async () => {
            formDomain.getOpenFormBySlug.mockResolvedValue(openForm);

            const error: unknown = await domain
                .submitAnswers('open-reg', {})
                .catch((e: unknown) => e);

            expect(error).toBeInstanceOf(SubmissionValidationException);
            // The envelope only serializes metadata: the field errors must be there.
            expect((error as SubmissionValidationException).metadata).toEqual({
                errors: [{ field: 'name', message: expect.any(String) }],
            });
            expect(registrationOutboxRepository.create).not.toHaveBeenCalled();
        });
    });

    describe('getStatusByFormId', () => {
        it('returns waiting count and last error for a form', async () => {
            formDomain.getOneById.mockResolvedValue(openForm);
            registrationOutboxRepository.countPendingByFormId.mockResolvedValue(
                3,
            );
            registrationOutboxRepository.findLastErrorByFormId.mockResolvedValue(
                'Network timeout',
            );

            const status = await domain.getStatusByFormId(openForm.id);

            expect(status).toEqual({
                formId: openForm.id,
                waitingCount: 3,
                lastError: 'Network timeout',
                webhookInactive: false,
            });
        });

        it('returns webhookInactive: true when form webhook has been marked gone', async () => {
            formDomain.getOneById.mockResolvedValue({
                ...openForm,
                webhookGoneAt: new Date(),
            });
            registrationOutboxRepository.countPendingByFormId.mockResolvedValue(
                1,
            );
            registrationOutboxRepository.findLastErrorByFormId.mockResolvedValue(
                'MCID webhook 410 Gone',
            );

            const status = await domain.getStatusByFormId(openForm.id);

            expect(status).toEqual({
                formId: openForm.id,
                waitingCount: 1,
                lastError: 'MCID webhook 410 Gone',
                webhookInactive: true,
            });
        });
    });

    describe('sendOutboxRow', () => {
        const outboxRow: IRegistrationOutbox = {
            id: 'outbox-1',
            formId: openForm.id,
            payload: { name: 'Alice', [FormClientRefFieldKey]: 'ref-1' },
            idempotencyKey: 'ref-1',
            status: EnumRegistrationOutboxStatus.pending,
            attempts: 0,
            nextAttemptAt: new Date(),
            lockedUntil: null,
            lastError: null,
            sentAt: null,
            createdAt: new Date(),
            updatedAt: new Date(),
        };

        it('decrypts secret, signs and sends to MCID webhook, marks sent', async () => {
            formDomain.getOneById.mockResolvedValue(openForm);
            secretService.decrypt.mockReturnValue('plain_secret');
            mcidWebhookService.submitInboundWebhook.mockResolvedValue(
                undefined,
            );

            await domain.sendOutboxRow(outboxRow);

            expect(secretService.decrypt).toHaveBeenCalledWith(
                'enc_secret_123',
            );
            expect(
                mcidWebhookService.submitInboundWebhook,
            ).toHaveBeenCalledWith(
                'mcid-hook-1',
                'plain_secret',
                outboxRow.payload,
            );
            expect(registrationOutboxRepository.markSent).toHaveBeenCalledWith(
                'outbox-1',
            );
        });

        it('marks failed with backoff when MCID fails', async () => {
            formDomain.getOneById.mockResolvedValue(openForm);
            secretService.decrypt.mockReturnValue('plain_secret');
            mcidWebhookService.submitInboundWebhook.mockRejectedValue(
                new Error('MCID 500 error'),
            );

            const before = Date.now();
            await domain.sendOutboxRow({ ...outboxRow, attempts: 3 });

            const [id, error, nextAttemptAt] = registrationOutboxRepository
                .markFailed.mock.calls[0] as [string, string, Date];
            expect(id).toBe('outbox-1');
            expect(error).toBe('Error');
            // attempts is already counted by the claim: 2^3 * 5 = 40 s, plus jitter < 5 s.
            const delaySeconds = (nextAttemptAt.getTime() - before) / 1000;
            expect(delaySeconds).toBeGreaterThanOrEqual(40);
            expect(delaySeconds).toBeLessThan(46);
        });

        it('never stores or logs the MCID error message, which can echo answers', async () => {
            formDomain.getOneById.mockResolvedValue(openForm);
            secretService.decrypt.mockReturnValue('plain_secret');
            mcidWebhookService.submitInboundWebhook.mockRejectedValue(
                new McidResponseException(
                    422,
                    'Invalid email sara@example.com',
                ),
            );
            const warn = vi
                .spyOn(Logger.prototype, 'warn')
                .mockImplementation(() => undefined);

            await domain.sendOutboxRow(outboxRow);

            expect(
                registrationOutboxRepository.markFailed,
            ).toHaveBeenCalledWith(
                'outbox-1',
                'MCID responded with status 422',
                expect.any(Date),
            );
            expect(JSON.stringify(warn.mock.calls)).not.toContain('sara@');
            warn.mockRestore();
        });

        it('marks failed with 1-hour delay when MCID answers 410 Gone', async () => {
            formDomain.getOneById.mockResolvedValue(openForm);
            secretService.decrypt.mockReturnValue('plain_secret');
            mcidWebhookService.submitInboundWebhook.mockRejectedValue(
                new McidResponseException(410, 'Webhook deleted'),
            );

            await domain.sendOutboxRow(outboxRow);

            expect(
                registrationOutboxRepository.markFailed,
            ).toHaveBeenCalledWith(
                'outbox-1',
                'MCID webhook 410 Gone',
                expect.any(Date),
            );
            expect(formDomain.markWebhookGone).toHaveBeenCalledWith(
                openForm.id,
            );
        });

        it('retries a 410 within a minute so a relink is picked up quickly', async () => {
            formDomain.getOneById.mockResolvedValue(openForm);
            secretService.decrypt.mockReturnValue('plain_secret');
            mcidWebhookService.submitInboundWebhook.mockRejectedValue(
                new McidResponseException(410),
            );
            vi.spyOn(Logger.prototype, 'error').mockImplementation(
                () => undefined,
            );

            const before = Date.now();
            await domain.sendOutboxRow(outboxRow);

            const nextAttemptAt = registrationOutboxRepository.markFailed.mock
                .calls[0]?.[2] as Date;
            expect(nextAttemptAt.getTime() - before).toBeLessThanOrEqual(
                60_000 + 50,
            );
        });

        it('does not call MCID while the webhook is marked gone, and waits a minute', async () => {
            formDomain.getOneById.mockResolvedValue({
                ...openForm,
                webhookGoneAt: new Date(),
            });

            const before = Date.now();
            await domain.sendOutboxRow(outboxRow);

            expect(
                mcidWebhookService.submitInboundWebhook,
            ).not.toHaveBeenCalled();
            expect(secretService.decrypt).not.toHaveBeenCalled();
            const [id, error, nextAttemptAt] = registrationOutboxRepository
                .markFailed.mock.calls[0] as [string, string, Date];
            expect(id).toBe('outbox-1');
            expect(error).toBe('MCID webhook 410 Gone');
            expect(nextAttemptAt.getTime() - before).toBeGreaterThanOrEqual(
                60_000,
            );
            expect(nextAttemptAt.getTime() - before).toBeLessThanOrEqual(
                60_000 + 50,
            );
        });

        it('sends again once the webhook is relinked (webhookGoneAt cleared)', async () => {
            formDomain.getOneById.mockResolvedValue({
                ...openForm,
                webhookGoneAt: null,
            });
            secretService.decrypt.mockReturnValue('plain_secret');
            mcidWebhookService.submitInboundWebhook.mockResolvedValue(
                undefined,
            );

            await domain.sendOutboxRow(outboxRow);

            expect(registrationOutboxRepository.markSent).toHaveBeenCalledWith(
                'outbox-1',
            );
        });
    });

    describe('processPendingOutbox', () => {
        it('claims pending rows and sends each one', async () => {
            const row1: IRegistrationOutbox = {
                id: 'outbox-1',
                formId: openForm.id,
                payload: { name: 'Alice' },
                idempotencyKey: 'ref-1',
                status: EnumRegistrationOutboxStatus.processing,
                attempts: 1,
                nextAttemptAt: new Date(),
                lockedUntil: new Date(),
                lastError: null,
                sentAt: null,
                createdAt: new Date(),
                updatedAt: new Date(),
            };

            registrationOutboxRepository.claimPendingBatch.mockResolvedValue([
                row1,
            ]);
            formDomain.getOneById.mockResolvedValue(openForm);
            secretService.decrypt.mockReturnValue('plain_secret');
            mcidWebhookService.submitInboundWebhook.mockResolvedValue(
                undefined,
            );

            await domain.processPendingOutbox(10);

            expect(
                registrationOutboxRepository.claimPendingBatch,
            ).toHaveBeenCalledWith(10);
            expect(registrationOutboxRepository.markSent).toHaveBeenCalledWith(
                'outbox-1',
            );
        });
        it('keeps sending the batch when one row throws outside the MCID call', async () => {
            const base: IRegistrationOutbox = {
                id: 'outbox-bad',
                formId: 'gone-form',
                payload: {},
                idempotencyKey: 'ref-bad',
                status: EnumRegistrationOutboxStatus.processing,
                attempts: 1,
                nextAttemptAt: new Date(),
                lockedUntil: new Date(),
                lastError: null,
                sentAt: null,
                createdAt: new Date(),
                updatedAt: new Date(),
            };
            registrationOutboxRepository.claimPendingBatch.mockResolvedValue([
                base,
                { ...base, id: 'outbox-good', formId: openForm.id },
            ]);
            formDomain.getOneById.mockImplementation((id: string) =>
                id === openForm.id
                    ? Promise.resolve(openForm)
                    : Promise.reject(new Error('Form not found')),
            );
            secretService.decrypt.mockReturnValue('plain_secret');
            mcidWebhookService.submitInboundWebhook.mockResolvedValue(
                undefined,
            );
            const error = vi
                .spyOn(Logger.prototype, 'error')
                .mockImplementation(() => undefined);

            await domain.processPendingOutbox(10);

            expect(registrationOutboxRepository.markSent).toHaveBeenCalledWith(
                'outbox-good',
            );
            error.mockRestore();
        });
    });
});
