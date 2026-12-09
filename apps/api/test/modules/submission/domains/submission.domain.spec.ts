import { Logger } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DatabaseService } from '@common/database/services/database.service';
import { McidResponseException } from '@common/mcid/exceptions/mcid.response.exception';
import type { McidWebhookService } from '@common/mcid/services/mcid.webhook.service';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { SecretService } from '@common/secret/services/secret.service';
import {
    FormClientRefFieldKey,
    FormReservedDiscordFieldKey,
} from '@modules/form/constants/form.constant';
import type { FormDomain } from '@modules/form/domains/form.domain';
import { EnumFormFieldType } from '@modules/form/enums/form.field-type.enum';
import { EnumFormPurpose } from '@modules/form/enums/form.purpose.enum';
import { EnumFormStatus } from '@modules/form/enums/form.status.enum';
import type { IFormWithFields } from '@modules/form/interfaces/form.interface';
import type { PersonDomain } from '@modules/person/domains/person.domain';
import { PersonMemberRequiredException } from '@modules/person/exceptions/person.member-required.exception';
import { SubmissionDomain } from '@modules/submission/domains/submission.domain';
import { EnumRegistrationOutboxStatus } from '@modules/submission/enums/submission.registration-outbox-status.enum';
import { SubmissionFormNotLinkedException } from '@modules/submission/exceptions/submission.form-not-linked.exception';
import { SubmissionImportCsvInvalidException } from '@modules/submission/exceptions/submission.import-csv-invalid.exception';
import { SubmissionNotFoundException } from '@modules/submission/exceptions/submission.not-found.exception';
import { SubmissionPullAlreadyRunningException } from '@modules/submission/exceptions/submission.pull-already-running.exception';
import { SubmissionValidationException } from '@modules/submission/exceptions/submission.validation.exception';
import type { IRegistrationOutbox } from '@modules/submission/interfaces/submission.registration-outbox.interface';
import type { ISubmission } from '@modules/submission/interfaces/submission.interface';
import type { RegistrationOutboxRepository } from '@modules/submission/repositories/submission.registration-outbox.repository';
import type { SubmissionRepository } from '@modules/submission/repositories/submission.repository';
import { SubmissionCsvUtil } from '@modules/submission/utils/submission.csv.util';
import { SubmissionValidatorUtil } from '@modules/submission/utils/submission.validator.util';
import type { TeamDomain } from '@modules/team/domains/team.domain';
import type { WorkflowDomain } from '@modules/workflow/domains/workflow.domain';

const now = new Date('2026-10-01T00:00:00Z');

const submission: ISubmission = {
    id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
    formId: 'form-1',
    mcidSubmissionId: 'mcid-sub-1',
    clientRef: 'ref-1',
    receivedAt: now,
    ingestedAt: now,
    submitterEmail: 'alice@example.com',
    submitterDiscordId: '123456789012345678',
    eventPersonId: 'ep-1',
    isCurrent: true,
    unlinkedReason: null,
    createdAt: now,
    updatedAt: now,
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
            settings: null,
            position: 1,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
    ],
};

const feedbackForm: IFormWithFields = {
    ...openForm,
    id: 'form-feedback',
    purpose: EnumFormPurpose.other,
    workflowId: null,
};

describe('SubmissionDomain', () => {
    const submissionRepository = {
        findWithPaginationOffsetByStaff: vi.fn(),
        findOneById: vi.fn(),
        findOneByMcidSubmissionIdInTx: vi.fn(),
        findOneByClientRefInTx: vi.fn(),
        findCursorByFormId: vi.fn(),
        findCursorByFormIdInTx: vi.fn(),
        upsertCursor: vi.fn(),
        upsertCursorInTx: vi.fn(),
        create: vi.fn(),
        createInTx: vi.fn(),
        createAnswersInTx: vi.fn(),
        demotePreviousSubmissionsInTx: vi.fn(),
        tryAcquireAdvisoryLockInTx: vi.fn().mockResolvedValue(true),
        findLastErrorByFormId: vi.fn(),
        findLastPulledAtByFormId: vi.fn(),
        findAnswersBySubmissionIds: vi.fn().mockResolvedValue([]),
        findAnswersBySubmissionId: vi.fn().mockResolvedValue([]),
        findHistoryByEventPersonId: vi.fn().mockResolvedValue([]),
        findHistoryByEmail: vi.fn().mockResolvedValue([]),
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

    const personDomain = {
        matchOrCreatePerson: vi.fn(),
        findEventPersonByEventAndPerson: vi.fn(),
        findBySubmitter: vi.fn(),
        createEventPerson: vi.fn(),
        findEventPersonIdsByFilter: vi.fn().mockResolvedValue([]),
        findDetailsByIds: vi.fn().mockResolvedValue(new Map()),
        getOneDetailById: vi.fn(),
        assignTeam: vi.fn(),
    };

    const workflowDomain = {
        getIntakeStage: vi.fn(),
        getOneById: vi.fn(),
        findStagesByWorkflowIds: vi.fn().mockResolvedValue([]),
        getStageById: vi.fn(),
    };

    const teamDomain = {
        findByIds: vi.fn().mockResolvedValue(new Map()),
        getOneById: vi.fn(),
        findOrCreateByName: vi.fn(),
        resolveByName: vi.fn(),
    };

    const validatorUtil = new SubmissionValidatorUtil();
    const submissionCsvUtil = new SubmissionCsvUtil();
    const paginationService = new PaginationService();

    const secretService = {
        decrypt: vi.fn(),
    };

    const mcidWebhookService = {
        submitInboundWebhook: vi.fn(),
        listSubmissions: vi.fn(),
    };

    const databaseService = {
        withTransaction: vi.fn(async (cb: (tx: any) => Promise<any>) =>
            cb({} as any),
        ),
    };

    const domain = new SubmissionDomain(
        submissionRepository as unknown as SubmissionRepository,
        registrationOutboxRepository as unknown as RegistrationOutboxRepository,
        formDomain as unknown as FormDomain,
        personDomain as unknown as PersonDomain,
        workflowDomain as unknown as WorkflowDomain,
        teamDomain as unknown as TeamDomain,
        validatorUtil,
        submissionCsvUtil,
        secretService as unknown as SecretService,
        mcidWebhookService as unknown as McidWebhookService,
        databaseService as unknown as DatabaseService,
        paginationService,
    );

    beforeEach(() => {
        vi.resetAllMocks();
        submissionRepository.tryAcquireAdvisoryLockInTx.mockResolvedValue(true);
        submissionRepository.findAnswersBySubmissionIds.mockResolvedValue([]);
        submissionRepository.findAnswersBySubmissionId.mockResolvedValue([]);
        submissionRepository.findHistoryByEventPersonId.mockResolvedValue([]);
        submissionRepository.findHistoryByEmail.mockResolvedValue([]);
        personDomain.findDetailsByIds.mockResolvedValue(new Map());
        workflowDomain.findStagesByWorkflowIds.mockResolvedValue([]);
        teamDomain.findByIds.mockResolvedValue(new Map());
        databaseService.withTransaction.mockImplementation(async (cb: any) =>
            cb({} as any),
        );
    });

    describe('getOneById', () => {
        it('returns the submission row', async () => {
            submissionRepository.findOneById.mockResolvedValue(submission);

            await expect(domain.getOneById(submission.id)).resolves.toBe(
                submission,
            );
        });

        it('throws when the submission is missing', async () => {
            submissionRepository.findOneById.mockResolvedValue(null);

            await expect(domain.getOneById(submission.id)).rejects.toThrow(
                SubmissionNotFoundException,
            );
        });
    });

    describe('responses dashboard (listSubmissions and getSubmissionDetail)', () => {
        it('returns the submission detail when it exists', async () => {
            submissionRepository.findOneById.mockResolvedValue(submission);
            formDomain.getOneById.mockResolvedValue(openForm);
            submissionRepository.findAnswersBySubmissionId.mockResolvedValue([
                {
                    id: 'a-1',
                    submissionId: submission.id,
                    fieldKey: 'name',
                    value: 'Ada',
                },
            ]);
            personDomain.getOneDetailById.mockResolvedValue({
                id: 'ep-1',
                personId: 'p-1',
                name: 'Ada Lovelace',
                email: 'alice@example.com',
                discordId: '123456789012345678',
                stageId: 'stage-1',
                teamId: 'team-1',
            });
            workflowDomain.getStageById.mockResolvedValue({
                id: 'stage-1',
                name: 'Intake',
            });
            teamDomain.getOneById.mockResolvedValue({
                id: 'team-1',
                name: 'Team Alpha',
            });
            submissionRepository.findHistoryByEventPersonId.mockResolvedValue([
                submission,
            ]);

            const result = await domain.getSubmissionDetail(submission.id);

            expect(result.id).toBe(submission.id);
            expect(result.person).toEqual({
                id: 'p-1',
                name: 'Ada Lovelace',
                email: 'alice@example.com',
                discordId: '123456789012345678',
            });
            expect(result.eventPerson).toEqual({
                id: 'ep-1',
                stageId: 'stage-1',
                stageName: 'Intake',
                teamId: 'team-1',
                teamName: 'Team Alpha',
            });
            expect(result.answers).toEqual([
                {
                    id: 'a-1',
                    fieldKey: 'name',
                    label: 'Name',
                    type: 'short_text',
                    value: 'Ada',
                },
            ]);
            expect(result.history).toHaveLength(1);
        });

        it('uses the email history and the field key label for an unlinked submission', async () => {
            const unlinked = { ...submission, eventPersonId: null };
            submissionRepository.findOneById.mockResolvedValue(unlinked);
            formDomain.getOneById.mockResolvedValue(openForm);
            submissionRepository.findAnswersBySubmissionId.mockResolvedValue([
                {
                    id: 'a-2',
                    submissionId: unlinked.id,
                    fieldKey: 'removed_field',
                    value: 'x',
                },
            ]);
            submissionRepository.findHistoryByEmail.mockResolvedValue([
                unlinked,
            ]);

            const result = await domain.getSubmissionDetail(unlinked.id);

            expect(result.person).toBeNull();
            expect(result.eventPerson).toBeNull();
            expect(result.answers[0]?.label).toBe('removed_field');
            expect(
                submissionRepository.findHistoryByEmail,
            ).toHaveBeenCalledWith(unlinked.formId, unlinked.submitterEmail);
            expect(
                submissionRepository.findHistoryByEventPersonId,
            ).not.toHaveBeenCalled();
            expect(result.history).toEqual([
                expect.objectContaining({ id: unlinked.id, isCurrent: true }),
            ]);
        });

        it('throws when the submission is missing', async () => {
            submissionRepository.findOneById.mockResolvedValue(null);

            await expect(
                domain.getSubmissionDetail(submission.id),
            ).rejects.toThrow(SubmissionNotFoundException);
        });

        it('lists submissions with preview and resolved stage/team names', async () => {
            formDomain.getOneById.mockResolvedValue(openForm);
            submissionRepository.findWithPaginationOffsetByStaff.mockResolvedValue(
                {
                    data: [submission],
                    total: 1,
                    page: 1,
                    pageSize: 20,
                },
            );
            submissionRepository.findAnswersBySubmissionIds.mockResolvedValue([
                {
                    id: 'a-1',
                    submissionId: submission.id,
                    fieldKey: 'name',
                    value: 'Ada',
                },
            ]);
            personDomain.findDetailsByIds.mockResolvedValue(
                new Map([
                    [
                        'ep-1',
                        {
                            id: 'ep-1',
                            personId: 'p-1',
                            name: 'Ada Lovelace',
                            email: 'alice@example.com',
                            discordId: '123456789012345678',
                            workflowId: 'wf-1',
                            stageId: 'stage-1',
                            teamId: 'team-1',
                        },
                    ],
                ]),
            );
            workflowDomain.findStagesByWorkflowIds.mockResolvedValue([
                { id: 'stage-1', name: 'Intake' },
            ]);
            teamDomain.findByIds.mockResolvedValue(
                new Map([['team-1', { id: 'team-1', name: 'Team Alpha' }]]),
            );

            const result = await domain.listSubmissions(
                { page: 1, pageSize: 20, limit: 20, offset: 0 },
                { page: 1, pageSize: 20, formId: 'form-1' },
            );

            expect(result.data).toHaveLength(1);
            expect(result.data[0].preview).toEqual({ name: 'Ada' });
            expect(result.data[0].person?.name).toBe('Ada Lovelace');
            expect(result.data[0].eventPerson?.stageName).toBe('Intake');
            expect(result.data[0].eventPerson?.teamName).toBe('Team Alpha');
        });

        it('resolves eventPersonIds via personDomain when stageId or teamId filter is provided', async () => {
            formDomain.getOneById.mockResolvedValue(openForm);
            personDomain.findEventPersonIdsByFilter.mockResolvedValue([
                'ep-1',
                'ep-2',
            ]);
            submissionRepository.findWithPaginationOffsetByStaff.mockResolvedValue(
                {
                    data: [],
                    total: 0,
                    page: 1,
                    pageSize: 20,
                },
            );

            const result = await domain.listSubmissions(
                { page: 1, pageSize: 20, limit: 20, offset: 0 },
                {
                    page: 1,
                    pageSize: 20,
                    formId: 'form-1',
                    stageId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
                },
            );

            expect(
                personDomain.findEventPersonIdsByFilter,
            ).toHaveBeenCalledWith({
                eventId: openForm.eventId,
                stageId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
                teamId: undefined,
            });
            expect(result.data).toEqual([]);
        });

        it('passes the event persons whose name matches the search to the repository', async () => {
            formDomain.getOneById.mockResolvedValue(openForm);
            personDomain.findEventPersonIdsByFilter.mockResolvedValue(['ep-9']);
            submissionRepository.findWithPaginationOffsetByStaff.mockResolvedValue(
                { data: [], total: 0, page: 1, pageSize: 20 },
            );

            await domain.listSubmissions(
                { page: 1, pageSize: 20, limit: 20, offset: 0 },
                { page: 1, pageSize: 20, formId: 'form-1', search: 'sara' },
            );

            expect(
                personDomain.findEventPersonIdsByFilter,
            ).toHaveBeenCalledWith({
                eventId: openForm.eventId,
                search: 'sara',
            });
            expect(
                submissionRepository.findWithPaginationOffsetByStaff,
            ).toHaveBeenCalledWith(
                expect.anything(),
                expect.objectContaining({
                    search: 'sara',
                    searchEventPersonIds: ['ep-9'],
                    eventPersonIds: undefined,
                }),
            );
        });
    });

    describe('submitAnswers', () => {
        it('validates schema, writes outbox row, and kicks off background send', async () => {
            formDomain.getOpenFormBySlug.mockResolvedValue(openForm);
            registrationOutboxRepository.create.mockResolvedValue({
                id: 'outbox-1',
                formId: openForm.id,
                payload: { name: 'Alice', [FormClientRefFieldKey]: 'client-1' },
                idempotencyKey: 'client-1',
                status: EnumRegistrationOutboxStatus.pending,
                attempts: 0,
                nextAttemptAt: new Date(),
                lockedUntil: null,
                lastError: null,
                sentAt: null,
                createdAt: new Date(),
                updatedAt: new Date(),
            });
            formDomain.getOneById.mockResolvedValue(openForm);
            secretService.decrypt.mockReturnValue('plain_secret');
            mcidWebhookService.submitInboundWebhook.mockResolvedValue(
                undefined,
            );

            const result = await domain.submitAnswers(openForm.slug, {
                name: 'Alice',
            });

            expect(result).toEqual({ received: true });
            expect(registrationOutboxRepository.create).toHaveBeenCalledWith(
                expect.objectContaining({
                    formId: openForm.id,
                    payload: expect.objectContaining({ name: 'Alice' }),
                }),
            );
        });

        describe('team field', () => {
            const teamForm: IFormWithFields = {
                ...openForm,
                fields: [
                    ...openForm.fields,
                    {
                        ...openForm.fields[0],
                        id: 'field-team',
                        key: 'team',
                        type: EnumFormFieldType.team,
                        label: 'Team',
                        required: false,
                    },
                ],
            };

            const submit = async (answers: Record<string, unknown>) => {
                formDomain.getOpenFormBySlug.mockResolvedValue(teamForm);
                registrationOutboxRepository.create.mockResolvedValue({
                    id: 'outbox-t',
                    formId: teamForm.id,
                    payload: {},
                    idempotencyKey: 'c',
                    status: EnumRegistrationOutboxStatus.pending,
                    attempts: 0,
                    nextAttemptAt: new Date(),
                    lockedUntil: null,
                    lastError: null,
                    sentAt: null,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                });
                formDomain.getOneById.mockResolvedValue(teamForm);
                secretService.decrypt.mockReturnValue('plain_secret');
                mcidWebhookService.submitInboundWebhook.mockResolvedValue(
                    undefined,
                );
                return domain.submitAnswers(teamForm.slug, answers);
            };

            it('creates or finds the team at once, so the next teammate sees it', async () => {
                teamDomain.resolveByName.mockResolvedValue({
                    team: { id: 'team-robo' },
                    typedName: null,
                });

                await submit({ name: 'Alice', team: ' Robo ' });

                expect(teamDomain.resolveByName).toHaveBeenCalledWith(
                    'event-1',
                    'Robo',
                );
            });

            it('leaves the answer untouched in what is sent on', async () => {
                teamDomain.resolveByName.mockResolvedValue({
                    team: { id: 'team-robo' },
                    typedName: 'Robbo',
                });

                await submit({ name: 'Alice', team: 'Robbo' });

                expect(
                    registrationOutboxRepository.create,
                ).toHaveBeenCalledWith(
                    expect.objectContaining({
                        payload: expect.objectContaining({ team: 'Robbo' }),
                    }),
                );
            });

            it('does nothing for a registration that names no team', async () => {
                await submit({ name: 'Alice' });

                expect(teamDomain.resolveByName).not.toHaveBeenCalled();
            });

            it('never refuses the registration when the team cannot be prepared', async () => {
                teamDomain.resolveByName.mockRejectedValue(new Error('db'));

                await expect(
                    submit({ name: 'Alice', team: 'Robo' }),
                ).resolves.toEqual({ received: true });
            });
        });

        it('throws SubmissionValidationException on invalid answers', async () => {
            formDomain.getOpenFormBySlug.mockResolvedValue(openForm);

            await expect(
                domain.submitAnswers(openForm.slug, {}),
            ).rejects.toThrow(SubmissionValidationException);

            expect(registrationOutboxRepository.create).not.toHaveBeenCalled();
        });
    });

    describe('getStatusByFormId', () => {
        it('returns waiting count, last error, webhook inactive flag, and lastPulledAt', async () => {
            formDomain.getOneById.mockResolvedValue(openForm);
            registrationOutboxRepository.countPendingByFormId.mockResolvedValue(
                5,
            );
            registrationOutboxRepository.findLastErrorByFormId.mockResolvedValue(
                'MCID timeout',
            );
            submissionRepository.findLastErrorByFormId.mockResolvedValue(null);
            submissionRepository.findLastPulledAtByFormId.mockResolvedValue(
                now,
            );

            const result = await domain.getStatusByFormId(openForm.id);

            expect(result).toEqual({
                formId: openForm.id,
                waitingCount: 5,
                lastError: 'MCID timeout',
                webhookInactive: false,
                lastPulledAt: now.toISOString(),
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

    describe('pullSubmissions', () => {
        it('throws SubmissionFormNotLinkedException when form has no webhookId', async () => {
            formDomain.getOneById.mockResolvedValue({
                ...openForm,
                webhookId: null,
            });

            await expect(domain.pullSubmissions('form-1')).rejects.toThrow(
                SubmissionFormNotLinkedException,
            );
        });

        it('throws SubmissionPullAlreadyRunningException when another pull is active', async () => {
            formDomain.getOneById.mockImplementation(async () => {
                // Simulate in-flight pull while second call happens
                await domain.pullSubmissions('form-1').catch(() => {});
                return openForm;
            });

            // Set up active pull
            (domain as any).activePulls.add('form-1');

            await expect(domain.pullSubmissions('form-1')).rejects.toThrow(
                SubmissionPullAlreadyRunningException,
            );

            (domain as any).activePulls.delete('form-1');
        });

        it('skips when scheduled pull encounters active lock', async () => {
            (domain as any).activePulls.add('form-1');
            submissionRepository.findLastPulledAtByFormId.mockResolvedValue(
                now,
            );

            const result = await domain.pullSubmissions('form-1', true);

            expect(result).toEqual({
                formId: 'form-1',
                newSubmissions: 0,
                skipped: 0,
                unlinked: 0,
                lastPulledAt: now,
            });

            (domain as any).activePulls.delete('form-1');
        });

        it('ingests new registration submission, matches person, and creates event person at intake stage', async () => {
            formDomain.getOneById.mockResolvedValue(openForm);
            submissionRepository.findCursorByFormId.mockResolvedValue(null);
            mcidWebhookService.listSubmissions
                .mockResolvedValueOnce({
                    submissions: [
                        {
                            id: 'mcid-sub-1',
                            receivedAt: '2026-11-20T10:00:00Z',
                            payload: {
                                name: 'Bob',
                                email: 'bob@example.com',
                                [FormReservedDiscordFieldKey]:
                                    '987654321098765432',
                                [FormClientRefFieldKey]: 'client-bob-1',
                            },
                        },
                    ],
                    nextCursor: 'cursor-page-2',
                })
                .mockResolvedValueOnce({
                    submissions: [],
                    nextCursor: null,
                });

            submissionRepository.findOneByMcidSubmissionIdInTx.mockResolvedValue(
                null,
            );
            submissionRepository.findOneByClientRefInTx.mockResolvedValue(null);
            personDomain.matchOrCreatePerson.mockResolvedValue({
                id: 'person-bob',
                name: 'Bob',
                email: 'bob@example.com',
            });
            personDomain.findEventPersonByEventAndPerson.mockResolvedValue(
                null,
            );
            workflowDomain.getIntakeStage.mockResolvedValue({
                id: 'stage-intake',
            });
            workflowDomain.getOneById.mockResolvedValue({
                id: 'workflow-1',
                personTypeId: 'type-participant',
            });
            personDomain.createEventPerson.mockResolvedValue({
                id: 'ep-bob',
                personId: 'person-bob',
                stageId: 'stage-intake',
            });
            submissionRepository.createInTx.mockResolvedValue({
                id: 'sub-bob-1',
            });

            const result = await domain.pullSubmissions('form-1');

            expect(result.newSubmissions).toBe(1);
            expect(result.skipped).toBe(0);
            expect(result.unlinked).toBe(0);
            expect(personDomain.matchOrCreatePerson).toHaveBeenCalledWith(
                expect.objectContaining({
                    name: 'Bob',
                    email: 'bob@example.com',
                    discordId: '987654321098765432',
                }),
            );
            expect(personDomain.createEventPerson).toHaveBeenCalledWith(
                expect.objectContaining({
                    personId: 'person-bob',
                    stageId: 'stage-intake',
                }),
            );
            expect(submissionRepository.upsertCursorInTx).toHaveBeenCalledWith(
                expect.anything(),
                'form-1',
                'cursor-page-2',
                null,
            );
        });

        describe('a Discord ID typed with another email', () => {
            const claimForm: IFormWithFields = {
                ...openForm,
                fields: [
                    ...openForm.fields,
                    {
                        ...openForm.fields[0],
                        id: 'field-team',
                        key: 'team',
                        type: EnumFormFieldType.team,
                        label: 'Team',
                        required: false,
                        position: 2,
                    },
                ],
            };

            const ingest = async (email: string) => {
                formDomain.getOneById.mockResolvedValue(claimForm);
                submissionRepository.findCursorByFormId.mockResolvedValue(null);
                mcidWebhookService.listSubmissions
                    .mockResolvedValueOnce({
                        submissions: [
                            {
                                id: 'mcid-sub-claim',
                                receivedAt: '2026-11-20T10:00:00Z',
                                payload: {
                                    name: 'Mallory',
                                    email,
                                    team: 'Robo',
                                    [FormReservedDiscordFieldKey]:
                                        '987654321098765432',
                                    [FormClientRefFieldKey]: 'client-claim-1',
                                },
                            },
                        ],
                        nextCursor: null,
                    })
                    .mockResolvedValueOnce({
                        submissions: [],
                        nextCursor: null,
                    });
                submissionRepository.findOneByMcidSubmissionIdInTx.mockResolvedValue(
                    null,
                );
                submissionRepository.findOneByClientRefInTx.mockResolvedValue(
                    null,
                );
                personDomain.matchOrCreatePerson.mockResolvedValue({
                    id: 'person-bob',
                    name: 'Bob',
                    email: 'bob@example.com',
                    discordId: '987654321098765432',
                });
                submissionRepository.createInTx.mockResolvedValue({
                    id: 'sub-claim-1',
                });
                return domain.pullSubmissions('form-1');
            };

            it('links nothing and changes nothing on a participant already registered', async () => {
                personDomain.findEventPersonByEventAndPerson.mockResolvedValue({
                    id: 'ep-bob',
                    personId: 'person-bob',
                });

                const result = await ingest('mallory@example.com');

                expect(result.unlinked).toBe(1);
                expect(
                    submissionRepository.demotePreviousSubmissionsInTx,
                ).not.toHaveBeenCalled();
                expect(personDomain.createEventPerson).not.toHaveBeenCalled();
                expect(teamDomain.resolveByName).not.toHaveBeenCalled();
                expect(personDomain.assignTeam).not.toHaveBeenCalled();
                expect(submissionRepository.createInTx).toHaveBeenCalledWith(
                    expect.anything(),
                    expect.objectContaining({
                        eventPersonId: null,
                        submitterEmail: 'mallory@example.com',
                        unlinkedReason: expect.stringContaining('Discord ID'),
                    }),
                );
            });

            it('does not register the person for the event', async () => {
                personDomain.findEventPersonByEventAndPerson.mockResolvedValue(
                    null,
                );

                const result = await ingest('mallory@example.com');

                expect(result.unlinked).toBe(1);
                expect(personDomain.createEventPerson).not.toHaveBeenCalled();
            });

            it('still links the participant when the email is theirs', async () => {
                personDomain.findEventPersonByEventAndPerson.mockResolvedValue({
                    id: 'ep-bob',
                    personId: 'person-bob',
                });
                teamDomain.resolveByName.mockResolvedValue({
                    team: { id: 'team-robo' },
                    typedName: null,
                });

                const result = await ingest('Bob@Example.com');

                expect(result.unlinked).toBe(0);
                expect(
                    submissionRepository.demotePreviousSubmissionsInTx,
                ).toHaveBeenCalledWith(expect.anything(), 'form-1', 'ep-bob');
                expect(personDomain.assignTeam).toHaveBeenCalledWith(
                    'ep-bob',
                    { teamId: 'team-robo' },
                    { typedName: null },
                );
            });
        });

        describe('team field', () => {
            const teamForm: IFormWithFields = {
                ...openForm,
                fields: [
                    ...openForm.fields,
                    {
                        ...openForm.fields[0],
                        id: 'field-team',
                        key: 'team',
                        type: EnumFormFieldType.team,
                        label: 'Team',
                        required: false,
                        position: 2,
                    },
                ],
            };

            const pullOne = async (team: unknown) => {
                formDomain.getOneById.mockResolvedValue(teamForm);
                submissionRepository.findCursorByFormId.mockResolvedValue(null);
                mcidWebhookService.listSubmissions.mockResolvedValueOnce({
                    submissions: [
                        {
                            id: 'mcid-sub-team',
                            receivedAt: '2026-11-20T10:00:00Z',
                            payload: {
                                name: 'Bob',
                                email: 'bob@example.com',
                                team,
                                [FormClientRefFieldKey]: 'client-team-1',
                            },
                        },
                    ],
                    nextCursor: null,
                });
                submissionRepository.findOneByMcidSubmissionIdInTx.mockResolvedValue(
                    null,
                );
                submissionRepository.findOneByClientRefInTx.mockResolvedValue(
                    null,
                );
                personDomain.matchOrCreatePerson.mockResolvedValue({
                    id: 'person-bob',
                });
                personDomain.findEventPersonByEventAndPerson.mockResolvedValue(
                    null,
                );
                workflowDomain.getIntakeStage.mockResolvedValue({
                    id: 'stage-intake',
                });
                workflowDomain.getOneById.mockResolvedValue({
                    id: 'workflow-1',
                    personTypeId: 'type-participant',
                });
                personDomain.createEventPerson.mockResolvedValue({
                    id: 'ep-bob',
                });
                submissionRepository.createInTx.mockResolvedValue({
                    id: 'sub-team-1',
                });
                return domain.pullSubmissions('form-1');
            };

            it('puts the participant in the team they chose or named', async () => {
                teamDomain.resolveByName.mockResolvedValue({
                    team: { id: 'team-robo' },
                    typedName: null,
                });

                const result = await pullOne(' Robo ');

                expect(result.newSubmissions).toBe(1);
                expect(teamDomain.resolveByName).toHaveBeenCalledWith(
                    'event-1',
                    'Robo',
                );
                expect(personDomain.assignTeam).toHaveBeenCalledWith(
                    'ep-bob',
                    { teamId: 'team-robo' },
                    { typedName: null },
                );
            });

            it('remembers what was typed when the team was matched by similarity', async () => {
                teamDomain.resolveByName.mockResolvedValue({
                    team: { id: 'team-robo' },
                    typedName: 'Robbo',
                });

                await pullOne('Robbo');

                expect(personDomain.assignTeam).toHaveBeenCalledWith(
                    'ep-bob',
                    { teamId: 'team-robo' },
                    { typedName: 'Robbo' },
                );
            });

            it('leaves the team empty when the answer is blank', async () => {
                await pullOne('');

                expect(teamDomain.resolveByName).not.toHaveBeenCalled();
                expect(personDomain.assignTeam).not.toHaveBeenCalled();
            });

            it('still takes the registration when the team cannot be joined', async () => {
                teamDomain.resolveByName.mockResolvedValue({
                    team: { id: 'team-robo' },
                    typedName: null,
                });
                personDomain.assignTeam.mockRejectedValue(
                    new Error('not a participant'),
                );

                const result = await pullOne('Robo');

                expect(result.newSubmissions).toBe(1);
                expect(result.unlinked).toBe(0);
            });

            it('leaves an archived team to HR', async () => {
                teamDomain.resolveByName.mockResolvedValue({
                    team: null,
                    typedName: null,
                });

                await pullOne('Old');

                expect(personDomain.assignTeam).not.toHaveBeenCalled();
            });
        });

        it('keeps the stored cursor when the last page has no next cursor', async () => {
            formDomain.getOneById.mockResolvedValue(openForm);
            submissionRepository.findCursorByFormId.mockResolvedValue({
                cursor: 'cursor-stored',
                lastPulledAt: new Date(),
            });
            mcidWebhookService.listSubmissions.mockResolvedValueOnce({
                submissions: [{ id: 'mcid-last', payload: {} }],
                nextCursor: null,
            });
            submissionRepository.findOneByMcidSubmissionIdInTx.mockResolvedValue(
                {
                    id: 'sub-existing',
                },
            );

            await domain.pullSubmissions('form-1');

            expect(submissionRepository.upsertCursorInTx).toHaveBeenCalledWith(
                expect.anything(),
                'form-1',
                'cursor-stored',
                null,
            );
        });

        it('skips already ingested submissions (deduplication)', async () => {
            formDomain.getOneById.mockResolvedValue(openForm);
            submissionRepository.findCursorByFormId.mockResolvedValue({
                cursor: 'cur-1',
            });
            mcidWebhookService.listSubmissions.mockResolvedValueOnce({
                submissions: [
                    {
                        id: 'mcid-already-seen',
                        payload: { email: 'seen@example.com' },
                    },
                ],
                nextCursor: null,
            });
            submissionRepository.findOneByMcidSubmissionIdInTx.mockResolvedValue(
                {
                    id: 'existing-sub',
                },
            );

            const result = await domain.pullSubmissions('form-1');

            expect(result.skipped).toBe(1);
            expect(result.newSubmissions).toBe(0);
            expect(personDomain.matchOrCreatePerson).not.toHaveBeenCalled();
        });

        it('demotes previous submissions on resubmission without creating a second event person', async () => {
            formDomain.getOneById.mockResolvedValue(openForm);
            submissionRepository.findCursorByFormId.mockResolvedValue(null);
            mcidWebhookService.listSubmissions.mockResolvedValueOnce({
                submissions: [
                    {
                        id: 'mcid-resub',
                        payload: {
                            email: 'existing@example.com',
                            [FormClientRefFieldKey]: 'resub-ref',
                        },
                    },
                ],
                nextCursor: null,
            });

            submissionRepository.findOneByMcidSubmissionIdInTx.mockResolvedValue(
                null,
            );
            submissionRepository.findOneByClientRefInTx.mockResolvedValue(null);
            personDomain.matchOrCreatePerson.mockResolvedValue({
                id: 'person-existing',
                email: 'existing@example.com',
            });
            personDomain.findEventPersonByEventAndPerson.mockResolvedValue({
                id: 'ep-existing',
            });
            submissionRepository.createInTx.mockResolvedValue({
                id: 'sub-new',
            });

            const result = await domain.pullSubmissions('form-1');

            expect(result.newSubmissions).toBe(1);
            expect(personDomain.createEventPerson).not.toHaveBeenCalled();
            expect(
                submissionRepository.demotePreviousSubmissionsInTx,
            ).toHaveBeenCalledWith(expect.anything(), 'form-1', 'ep-existing');
        });

        it('stores non-member staff applicants as unlinked with visible reason', async () => {
            formDomain.getOneById.mockResolvedValue(openForm);
            submissionRepository.findCursorByFormId.mockResolvedValue(null);
            mcidWebhookService.listSubmissions.mockResolvedValueOnce({
                submissions: [
                    {
                        id: 'mcid-non-member',
                        payload: {
                            email: 'outsider@example.com',
                            name: 'Outsider',
                        },
                    },
                ],
                nextCursor: null,
            });

            submissionRepository.findOneByMcidSubmissionIdInTx.mockResolvedValue(
                null,
            );
            submissionRepository.findOneByClientRefInTx.mockResolvedValue(null);
            personDomain.matchOrCreatePerson.mockResolvedValue({
                id: 'person-outsider',
                name: 'Outsider',
                email: 'outsider@example.com',
            });
            personDomain.findEventPersonByEventAndPerson.mockResolvedValue(
                null,
            );
            workflowDomain.getIntakeStage.mockResolvedValue({
                id: 'stage-intake',
            });
            workflowDomain.getOneById.mockResolvedValue({
                id: 'workflow-1',
                personTypeId: 'type-staff',
            });
            personDomain.createEventPerson.mockRejectedValue(
                new PersonMemberRequiredException(),
            );
            submissionRepository.createInTx.mockResolvedValue({
                id: 'sub-unlinked',
            });

            const result = await domain.pullSubmissions('form-1');

            expect(result.unlinked).toBe(1);
            expect(submissionRepository.createInTx).toHaveBeenCalledWith(
                expect.anything(),
                expect.objectContaining({
                    eventPersonId: null,
                    unlinkedReason: 'Staff applicant is not a club member',
                }),
            );
        });

        it('links submissions on non-registration forms to existing event person without creating person', async () => {
            formDomain.getOneById.mockResolvedValue(feedbackForm);
            submissionRepository.findCursorByFormId.mockResolvedValue(null);
            mcidWebhookService.listSubmissions.mockResolvedValueOnce({
                submissions: [
                    {
                        id: 'mcid-feedback-1',
                        payload: {
                            email: 'participant@example.com',
                        },
                    },
                ],
                nextCursor: null,
            });

            submissionRepository.findOneByMcidSubmissionIdInTx.mockResolvedValue(
                null,
            );
            submissionRepository.findOneByClientRefInTx.mockResolvedValue(null);
            personDomain.findBySubmitter.mockResolvedValue({
                id: 'ep-participant',
            });
            submissionRepository.createInTx.mockResolvedValue({
                id: 'sub-fb-1',
            });

            const result = await domain.pullSubmissions(feedbackForm.id);

            expect(result.newSubmissions).toBe(1);
            expect(personDomain.matchOrCreatePerson).not.toHaveBeenCalled();
            expect(submissionRepository.createInTx).toHaveBeenCalledWith(
                expect.anything(),
                expect.objectContaining({
                    eventPersonId: 'ep-participant',
                    unlinkedReason: null,
                }),
            );
        });

        it('stores non-registration submissions with no matching participant as unlinked', async () => {
            formDomain.getOneById.mockResolvedValue(feedbackForm);
            submissionRepository.findCursorByFormId.mockResolvedValue(null);
            mcidWebhookService.listSubmissions.mockResolvedValueOnce({
                submissions: [
                    {
                        id: 'mcid-feedback-unknown',
                        payload: {
                            email: 'unknown@example.com',
                        },
                    },
                ],
                nextCursor: null,
            });

            submissionRepository.findOneByMcidSubmissionIdInTx.mockResolvedValue(
                null,
            );
            submissionRepository.findOneByClientRefInTx.mockResolvedValue(null);
            personDomain.findBySubmitter.mockResolvedValue(null);
            submissionRepository.createInTx.mockResolvedValue({
                id: 'sub-fb-2',
            });

            const result = await domain.pullSubmissions(feedbackForm.id);

            expect(result.unlinked).toBe(1);
            expect(personDomain.matchOrCreatePerson).not.toHaveBeenCalled();
            expect(submissionRepository.createInTx).toHaveBeenCalledWith(
                expect.anything(),
                expect.objectContaining({
                    eventPersonId: null,
                    unlinkedReason: 'No matching participant found in event',
                }),
            );
        });
    });

    describe('importCsv', () => {
        it('throws SubmissionImportCsvInvalidException when CSV is empty', async () => {
            formDomain.getOneById.mockResolvedValue(openForm);

            await expect(domain.importCsv('form-1', '')).rejects.toThrow(
                SubmissionImportCsvInvalidException,
            );
        });

        it('rejects a CSV row without a submission id, so a re-import cannot duplicate it', async () => {
            formDomain.getOneById.mockResolvedValue(openForm);

            await expect(
                domain.importCsv('form-1', 'name,email\nAda,ada@csv.com'),
            ).rejects.toThrow('row 2 has no submission id');
            expect(submissionRepository.createInTx).not.toHaveBeenCalled();
        });

        it('rejects a CSV row with an unreadable date', async () => {
            formDomain.getOneById.mockResolvedValue(openForm);
            submissionRepository.findOneByMcidSubmissionIdInTx.mockResolvedValue(
                null,
            );
            submissionRepository.findOneByClientRefInTx.mockResolvedValue(null);

            await expect(
                domain.importCsv(
                    'form-1',
                    'id,email,received_at\ncsv-1,ada@csv.com,not-a-date',
                ),
            ).rejects.toThrow('row 2 has an invalid date');
        });

        it('parses CSV rows and ingests them', async () => {
            formDomain.getOneById.mockResolvedValue(openForm);
            submissionRepository.findOneByMcidSubmissionIdInTx.mockResolvedValue(
                null,
            );
            submissionRepository.findOneByClientRefInTx.mockResolvedValue(null);
            personDomain.matchOrCreatePerson.mockResolvedValue({
                id: 'person-csv',
                name: 'CSV Alice',
                email: 'alice@csv.com',
            });
            personDomain.findEventPersonByEventAndPerson.mockResolvedValue(
                null,
            );
            workflowDomain.getIntakeStage.mockResolvedValue({
                id: 'stage-intake',
            });
            workflowDomain.getOneById.mockResolvedValue({
                id: 'workflow-1',
                personTypeId: 'type-participant',
            });
            personDomain.createEventPerson.mockResolvedValue({
                id: 'ep-csv',
            });
            submissionRepository.createInTx.mockResolvedValue({
                id: 'sub-csv-1',
            });

            submissionRepository.findCursorByFormIdInTx.mockResolvedValue({
                cursor: 'mcid-cursor-7',
            });

            const csv = `id,name,email\ncsv-1,CSV Alice,alice@csv.com`;
            const result = await domain.importCsv('form-1', csv);

            expect(result.newSubmissions).toBe(1);
            expect(result.skipped).toBe(0);
            expect(submissionRepository.createInTx).toHaveBeenCalled();
            expect(submissionRepository.upsertCursorInTx).toHaveBeenCalledWith(
                expect.anything(),
                'form-1',
                'mcid-cursor-7',
                null,
            );
        });
    });
});
