import type { IEmailSender } from '@common/email/interfaces/email.interface';
import type { DatabaseService } from '@common/database/services/database.service';
import { EmailSendDomain } from '@modules/email/domains/email.send.domain';
import { EmailSendMaxAttempts } from '@modules/email/constants/email.constant';
import { EmailNoRecipientsException } from '@modules/email/exceptions/email.no-recipients.exception';
import { EmailSendNotFailedException } from '@modules/email/exceptions/email.send.not-failed.exception';
import { EmailSendNotFoundException } from '@modules/email/exceptions/email.send.not-found.exception';
import { EmailSendTemplateMissingException } from '@modules/email/exceptions/email.send-template-missing.exception';
import { EmailTemplateNotFoundException } from '@modules/email/exceptions/email.template.not-found.exception';
import type { IEmailSend } from '@modules/email/interfaces/email.send.interface';
import type { IEmailTemplate } from '@modules/email/interfaces/email.template.interface';
import type { EmailSendRepository } from '@modules/email/repositories/email.send.repository';
import { EmailSendUtil } from '@modules/email/utils/email.send.util';
import { PersonBuiltinTypeKey } from '@modules/person/constants/person.constant';
import { WorkflowNotFoundException } from '@modules/workflow/exceptions/workflow.not-found.exception';
import type { EmailTemplateDomain } from '@modules/email/domains/email.template.domain';
import type { EventDomain } from '@modules/event/domains/event.domain';
import type { CheckinDomain } from '@modules/checkin/domains/checkin.domain';
import type { PersonDomain } from '@modules/person/domains/person.domain';
import type { PersonTypeDomain } from '@modules/person/domains/person.type.domain';
import type { TeamDomain } from '@modules/team/domains/team.domain';
import type { WorkflowDomain } from '@modules/workflow/domains/workflow.domain';

const eventId = '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11';
const workflowId = '1c1c8b6e-8f0f-4a53-9a43-2a5f3f2d9e22';
const typeId = '2d2d8b6e-8f0f-4a53-9a43-2a5f3f2d9e33';
const staffTypeId = '3e3e8b6e-8f0f-4a53-9a43-2a5f3f2d9e44';
const teamId = '4f4f8b6e-8f0f-4a53-9a43-2a5f3f2d9e55';
const templateId = '5a5a8b6e-8f0f-4a53-9a43-2a5f3f2d9e66';

const event = {
    id: eventId,
    name: 'Hack Night',
    startsAt: new Date('2026-12-10T18:00:00Z'),
    location: 'Room 1',
};

const baseDto = {
    eventId,
    workflowId,
    kind: 'accepted' as const,
};

const dates = {
    createdAt: new Date('2026-12-01T00:00:00Z'),
    updatedAt: new Date('2026-12-02T00:00:00Z'),
};

function buildSend(overrides: Partial<IEmailSend> = {}): IEmailSend {
    return {
        id: 's1',
        eventId,
        eventPersonId: 'ep1',
        kind: 'accepted',
        templateId,
        recipientEmail: 'a@b.c',
        recipientName: 'Sara B.',
        idempotencyKey: 'ep1:accepted',
        status: 'sending',
        attempts: 1,
        nextAttemptAt: new Date('2026-12-03T00:00:00Z'),
        lockedUntil: null,
        lastError: null,
        sentAt: null,
        createdBy: 'staff-1',
        ...dates,
        ...overrides,
    };
}

const template: IEmailTemplate = {
    id: templateId,
    eventId: null,
    personTypeId: null,
    kind: 'accepted',
    subject: 'You are in, {{name}}',
    body: 'Welcome {{name}} [QR code]',
    updatedBy: '1',
    ...dates,
};

describe('EmailSendDomain', () => {
    const emailSendRepository = {
        findWithPaginationOffsetByStaff: vi.fn(),
        findAllByEventIdAndKinds: vi.fn(),
        findOneById: vi.fn(),
        createManyInTx: vi.fn(),
        claimDueForSendInTx: vi.fn(),
        updateById: vi.fn(),
        resetFailedByEventIdAndKind: vi.fn(),
    };
    const emailTemplateDomain = {
        resolve: vi.fn(),
        render: vi.fn(
            (_t: IEmailTemplate, variables: Record<string, string>) => ({
                subject: template.subject.replace(
                    '{{name}}',
                    variables.name ?? '',
                ),
                body: template.body.replace('{{name}}', variables.name ?? ''),
            }),
        ),
        getOneById: vi.fn(),
    };
    const eventDomain = {
        getOneById: vi.fn(),
    };
    const workflowDomain = {
        getOneById: vi.fn(),
        getStageById: vi.fn(),
    };
    const personDomain = {
        getEventPersonsByStageIds: vi.fn(),
        getOneDetailById: vi.fn(),
    };
    const personTypeDomain = {
        getOneById: vi.fn(),
    };
    const teamDomain = {
        getOneById: vi.fn(),
    };
    const checkinDomain = {
        issue: vi.fn(),
        renderQr: vi.fn(),
    };
    const databaseService = {
        withTransaction: vi.fn(cb => cb('tx')),
    };
    const emailSender = {
        send: vi.fn(),
    };

    const domain = new EmailSendDomain(
        emailSendRepository as unknown as EmailSendRepository,
        emailTemplateDomain as unknown as EmailTemplateDomain,
        new EmailSendUtil(),
        eventDomain as unknown as EventDomain,
        workflowDomain as unknown as WorkflowDomain,
        personDomain as unknown as PersonDomain,
        personTypeDomain as unknown as PersonTypeDomain,
        teamDomain as unknown as TeamDomain,
        checkinDomain as unknown as CheckinDomain,
        databaseService as unknown as DatabaseService,
        emailSender as unknown as IEmailSender,
    );

    beforeEach(() => {
        vi.clearAllMocks();
        databaseService.withTransaction.mockImplementation(cb => cb('tx'));
        eventDomain.getOneById.mockResolvedValue(event);
        workflowDomain.getOneById.mockResolvedValue({
            id: workflowId,
            eventId,
            stages: [{ id: 'stage-1', kind: 'accepted' }],
        });
        personTypeDomain.getOneById.mockImplementation((id: string) =>
            Promise.resolve({
                id,
                name:
                    id === staffTypeId
                        ? PersonBuiltinTypeKey.staff
                        : 'participant',
            }),
        );
        workflowDomain.getStageById.mockResolvedValue({
            id: 'stage-1',
            kind: 'accepted',
        });
        checkinDomain.issue.mockResolvedValue({ token: 'tok-1' });
        checkinDomain.renderQr.mockResolvedValue('data:image/png;base64,AAEC');
        emailTemplateDomain.resolve.mockResolvedValue(template);
        emailTemplateDomain.getOneById.mockResolvedValue(template);
    });

    function stageOfKind(kind: 'accepted' | 'waitlisted' | 'rejected'): void {
        workflowDomain.getOneById.mockResolvedValue({
            id: workflowId,
            eventId,
            stages: [{ id: 'stage-1', kind }],
        });
    }

    function personDetail(overrides: Record<string, unknown> = {}) {
        return {
            id: 'ep1',
            personId: 'p1',
            email: 'a@b.c',
            name: 'Sara B.',
            typeId,
            teamId: null,
            ...overrides,
        };
    }

    describe('getPreview', () => {
        it('counts the eligible recipients and renders a sample', async () => {
            personDomain.getEventPersonsByStageIds.mockResolvedValue([
                personDetail({ id: 'ep1', email: 'a@b.c', name: 'Sara B.' }),
                personDetail({ id: 'ep2', email: 'x@y.z', name: 'Ali K.' }),
            ]);
            emailSendRepository.findAllByEventIdAndKinds.mockResolvedValue([
                buildSend(),
            ]);

            const result = await domain.getPreview(baseDto);

            expect(result).toEqual({
                eligibleCount: 1,
                sampleSubject: 'You are in, Ali K.',
                sampleHtml: 'Welcome Ali K. [QR code]',
            });
            expect(personDomain.getEventPersonsByStageIds).toHaveBeenCalledWith(
                eventId,
                ['stage-1'],
            );
            expect(emailTemplateDomain.render).toHaveBeenCalledWith(
                template,
                expect.objectContaining({
                    name: 'Ali K.',
                    qrCode: '[QR code]',
                }),
            );
        });

        it('throws no recipients when nobody qualifies', async () => {
            personDomain.getEventPersonsByStageIds.mockResolvedValue([]);
            emailSendRepository.findAllByEventIdAndKinds.mockResolvedValue([]);

            await expect(domain.getPreview(baseDto)).rejects.toBeInstanceOf(
                EmailNoRecipientsException,
            );
            expect(emailTemplateDomain.resolve).not.toHaveBeenCalled();
        });

        it('throws template missing when no template applies for a type', async () => {
            personDomain.getEventPersonsByStageIds.mockResolvedValue([
                personDetail(),
            ]);
            emailSendRepository.findAllByEventIdAndKinds.mockResolvedValue([]);
            emailTemplateDomain.resolve.mockRejectedValue(
                new EmailTemplateNotFoundException(),
            );

            await expect(domain.getPreview(baseDto)).rejects.toBeInstanceOf(
                EmailSendTemplateMissingException,
            );
        });

        it('refuses a workflow of another event', async () => {
            workflowDomain.getOneById.mockResolvedValue({
                id: workflowId,
                eventId: 'other',
                stages: [],
            });

            await expect(domain.getPreview(baseDto)).rejects.toBeInstanceOf(
                WorkflowNotFoundException,
            );
        });
    });

    describe('queueSend', () => {
        it('queues one pending send per eligible recipient', async () => {
            personDomain.getEventPersonsByStageIds.mockResolvedValue([
                personDetail({ id: 'ep1' }),
                personDetail({ id: 'ep2', email: 'x@y.z', name: 'Ali K.' }),
            ]);
            emailSendRepository.findAllByEventIdAndKinds.mockResolvedValue([]);
            emailSendRepository.createManyInTx.mockResolvedValue([
                buildSend({ eventPersonId: 'ep1' }),
                buildSend({ id: 's2', eventPersonId: 'ep2' }),
            ]);

            const result = await domain.queueSend(baseDto, 'staff-1');

            expect(result).toEqual({
                queued: 2,
                alreadySent: 0,
                skippedStaff: 0,
            });
            expect(emailSendRepository.createManyInTx).toHaveBeenCalledWith(
                'tx',
                expect.arrayContaining([
                    expect.objectContaining({
                        eventId,
                        eventPersonId: 'ep1',
                        kind: 'accepted',
                        templateId,
                        idempotencyKey: 'ep1:accepted',
                        status: 'pending',
                        createdBy: 'staff-1',
                    }),
                    expect.objectContaining({
                        eventPersonId: 'ep2',
                        idempotencyKey: 'ep2:accepted',
                    }),
                ]),
            );
        });

        it('skips staff for a waitlist or rejection and counts them', async () => {
            stageOfKind('waitlisted');
            personDomain.getEventPersonsByStageIds.mockResolvedValue([
                personDetail({ id: 'ep-staff', typeId: staffTypeId }),
                personDetail({ id: 'ep2' }),
            ]);
            emailSendRepository.findAllByEventIdAndKinds.mockResolvedValue([]);
            emailSendRepository.createManyInTx.mockResolvedValue([
                buildSend({ id: 's2', eventPersonId: 'ep2' }),
            ]);

            const result = await domain.queueSend(
                { ...baseDto, kind: 'waitlisted' },
                'staff-1',
            );

            expect(result).toEqual({
                queued: 1,
                alreadySent: 0,
                skippedStaff: 1,
            });
            const inserts = emailSendRepository.createManyInTx.mock.calls[0][1];
            expect(inserts).toHaveLength(1);
            expect(inserts[0].eventPersonId).toBe('ep2');
        });

        it('keeps staff among the acceptance recipients', async () => {
            personDomain.getEventPersonsByStageIds.mockResolvedValue([
                personDetail({ id: 'ep-staff', typeId: staffTypeId }),
            ]);
            emailSendRepository.findAllByEventIdAndKinds.mockResolvedValue([]);
            emailSendRepository.createManyInTx.mockResolvedValue([
                buildSend({ eventPersonId: 'ep-staff' }),
            ]);

            const result = await domain.queueSend(baseDto, 'staff-1');

            expect(result.skippedStaff).toBe(0);
            expect(result.queued).toBe(1);
        });

        it('throws no recipients when nobody qualifies', async () => {
            personDomain.getEventPersonsByStageIds.mockResolvedValue([]);
            emailSendRepository.findAllByEventIdAndKinds.mockResolvedValue([]);

            await expect(
                domain.queueSend(baseDto, 'staff-1'),
            ).rejects.toBeInstanceOf(EmailNoRecipientsException);
            expect(emailSendRepository.createManyInTx).not.toHaveBeenCalled();
        });

        it('answers queued 0 when everyone is already queued', async () => {
            personDomain.getEventPersonsByStageIds.mockResolvedValue([
                personDetail(),
            ]);
            emailSendRepository.findAllByEventIdAndKinds.mockResolvedValue([
                buildSend(),
            ]);

            await expect(domain.queueSend(baseDto, 'staff-1')).resolves.toEqual(
                {
                    queued: 0,
                    alreadySent: 1,
                    skippedStaff: 0,
                },
            );
            expect(emailSendRepository.createManyInTx).not.toHaveBeenCalled();
        });

        it('queues nobody twice on a double confirm and reports what won', async () => {
            personDomain.getEventPersonsByStageIds.mockResolvedValue([
                personDetail({ id: 'ep1' }),
                personDetail({ id: 'ep2', email: 'x@y.z', name: 'Ali K.' }),
            ]);
            emailSendRepository.findAllByEventIdAndKinds.mockResolvedValue([]);
            emailSendRepository.createManyInTx.mockResolvedValue([
                buildSend({ id: 's2', eventPersonId: 'ep2' }),
            ]);

            const result = await domain.queueSend(baseDto, 'staff-1');

            expect(result).toEqual({
                queued: 1,
                alreadySent: 1,
                skippedStaff: 0,
            });
        });

        it('throws template missing and queues nothing when a template does not resolve', async () => {
            personDomain.getEventPersonsByStageIds.mockResolvedValue([
                personDetail(),
            ]);
            emailSendRepository.findAllByEventIdAndKinds.mockResolvedValue([]);
            emailTemplateDomain.resolve.mockRejectedValue(
                new EmailTemplateNotFoundException(),
            );

            await expect(
                domain.queueSend(baseDto, 'staff-1'),
            ).rejects.toBeInstanceOf(EmailSendTemplateMissingException);
            expect(emailSendRepository.createManyInTx).not.toHaveBeenCalled();
        });
    });

    describe('getListOffsetByStaff', () => {
        it('delegates to the repository', async () => {
            const returned = {
                data: [buildSend()],
                total: 1,
                page: 1,
                pageSize: 20,
            };
            emailSendRepository.findWithPaginationOffsetByStaff.mockResolvedValue(
                returned,
            );
            const params = { page: 1, pageSize: 20, limit: 20, offset: 0 };
            const filters = {
                eventId,
                status: 'failed' as const,
                kind: 'accepted' as const,
            };

            await expect(
                domain.getListOffsetByStaff(params, filters),
            ).resolves.toBe(returned);
            expect(
                emailSendRepository.findWithPaginationOffsetByStaff,
            ).toHaveBeenCalledWith(params, filters);
        });
    });

    describe('resendOne', () => {
        it('resets one failed send to pending with a fresh attempt cycle', async () => {
            const failed = buildSend({
                status: 'failed',
                attempts: 5,
                lastError: 'boom',
            });
            emailSendRepository.findOneById.mockResolvedValue(failed);
            emailSendRepository.updateById.mockResolvedValue(
                buildSend({ status: 'pending', attempts: 0, lastError: null }),
            );

            await expect(domain.resendOne('s1')).resolves.toMatchObject({
                status: 'pending',
                attempts: 0,
            });
            expect(emailSendRepository.updateById).toHaveBeenCalledWith('s1', {
                status: 'pending',
                attempts: 0,
                nextAttemptAt: expect.any(Date),
                lockedUntil: null,
                lastError: null,
            });
        });

        it('throws not found for a missing send', async () => {
            emailSendRepository.findOneById.mockResolvedValue(null);

            await expect(domain.resendOne('nope')).rejects.toBeInstanceOf(
                EmailSendNotFoundException,
            );
        });

        it('refuses a send that is not failed', async () => {
            emailSendRepository.findOneById.mockResolvedValue(buildSend());

            await expect(domain.resendOne('s1')).rejects.toBeInstanceOf(
                EmailSendNotFailedException,
            );
            expect(emailSendRepository.updateById).not.toHaveBeenCalled();
        });
    });

    describe('resendFailed', () => {
        it('re-queues the failed rows of an event and kind', async () => {
            emailSendRepository.resetFailedByEventIdAndKind.mockResolvedValue([
                buildSend({ status: 'pending' }),
                buildSend({ id: 's2', status: 'pending' }),
            ]);
            emailSendRepository.findAllByEventIdAndKinds.mockResolvedValue([
                buildSend({ status: 'pending' }),
                buildSend({ id: 's2', status: 'pending' }),
                buildSend({ id: 's3', status: 'sent' }),
            ]);

            await expect(
                domain.resendFailed({ eventId, kind: 'accepted' }),
            ).resolves.toEqual({ resent: 2, skipped: 1 });
            expect(
                emailSendRepository.resetFailedByEventIdAndKind,
            ).toHaveBeenCalledWith(eventId, 'accepted', expect.any(Date));
            expect(eventDomain.getOneById).toHaveBeenCalledWith(eventId);
        });

        it('propagates a missing event', async () => {
            eventDomain.getOneById.mockRejectedValue(new Error('not found'));

            await expect(
                domain.resendFailed({ eventId, kind: 'accepted' }),
            ).rejects.toThrow('not found');
            expect(
                emailSendRepository.resetFailedByEventIdAndKind,
            ).not.toHaveBeenCalled();
        });
    });

    describe('processDueBatch', () => {
        it('delivers a claimed acceptance with its QR and marks it sent', async () => {
            const claimed = buildSend();
            emailSendRepository.claimDueForSendInTx.mockResolvedValue([
                claimed,
            ]);
            personDomain.getOneDetailById.mockResolvedValue({
                id: 'ep1',
                name: 'Sara B.',
                typeId,
                teamId: teamId,
            });
            teamDomain.getOneById.mockResolvedValue({
                id: teamId,
                name: 'Les Codeurs',
            });
            emailSender.send.mockResolvedValue({ success: true });
            emailSendRepository.updateById.mockResolvedValue(
                buildSend({ status: 'sent' }),
            );

            await expect(domain.processDueBatch()).resolves.toBe(1);

            expect(
                emailSendRepository.claimDueForSendInTx,
            ).toHaveBeenCalledWith(
                'tx',
                expect.any(Number),
                expect.any(Date),
                expect.any(Date),
            );
            expect(checkinDomain.issue).toHaveBeenCalledWith('ep1');
            expect(checkinDomain.renderQr).toHaveBeenCalledWith('tok-1');
            expect(emailTemplateDomain.render).toHaveBeenCalledWith(
                template,
                expect.objectContaining({ qrCode: '[QR code]' }),
            );
            expect(emailSender.send).toHaveBeenCalledWith({
                to: 'a@b.c',
                subject: 'You are in, Sara B.',
                html: 'Welcome Sara B. <img src="cid:hr-events-qr" alt="QR code" />',
                attachments: [
                    expect.objectContaining({ contentId: 'hr-events-qr' }),
                ],
            });
            expect(emailSendRepository.updateById).toHaveBeenCalledWith('s1', {
                status: 'sent',
                sentAt: expect.any(Date),
                lockedUntil: null,
                lastError: null,
            });
        });

        it('delivers a non acceptance without a QR token or attachment', async () => {
            const claimed = buildSend({ kind: 'waitlisted' });
            emailSendRepository.claimDueForSendInTx.mockResolvedValue([
                claimed,
            ]);
            workflowDomain.getStageById.mockResolvedValue({
                id: 'stage-2',
                kind: 'waitlisted',
            });
            personDomain.getOneDetailById.mockResolvedValue({
                id: 'ep1',
                name: 'Sara B.',
                typeId,
                teamId: null,
            });
            emailSender.send.mockResolvedValue({ success: true });
            emailSendRepository.updateById.mockResolvedValue(
                buildSend({ status: 'sent' }),
            );

            await domain.processDueBatch();

            expect(checkinDomain.issue).not.toHaveBeenCalled();
            expect(emailSender.send).toHaveBeenCalledWith({
                to: 'a@b.c',
                subject: 'You are in, Sara B.',
                html: 'Welcome Sara B. [QR code]',
                attachments: undefined,
            });
        });

        it('re-queues a delivery failure with an exponential backoff', async () => {
            const claimed = buildSend({ attempts: 2 });
            emailSendRepository.claimDueForSendInTx.mockResolvedValue([
                claimed,
            ]);
            personDomain.getOneDetailById.mockResolvedValue({
                id: 'ep1',
                name: 'Sara B.',
                typeId,
                teamId: null,
            });
            emailSender.send.mockResolvedValue({ success: false });
            emailSendRepository.updateById.mockResolvedValue(
                buildSend({ status: 'pending', attempts: 2, lastError: 'x' }),
            );

            await domain.processDueBatch();

            expect(emailSendRepository.updateById).toHaveBeenCalledWith('s1', {
                status: 'pending',
                nextAttemptAt: expect.any(Date),
                lockedUntil: null,
                lastError: 'The email provider refused the message',
            });
            const call = emailSendRepository.updateById.mock.calls[0];
            const waitMs =
                (call[1].nextAttemptAt as Date).getTime() - Date.now();
            expect(waitMs).toBeGreaterThan(60_000);
            expect(waitMs).toBeLessThan(240_000);
        });

        it('fails a send out after the max attempts', async () => {
            const claimed = buildSend({ attempts: EmailSendMaxAttempts });
            emailSendRepository.claimDueForSendInTx.mockResolvedValue([
                claimed,
            ]);
            personDomain.getOneDetailById.mockResolvedValue({
                id: 'ep1',
                name: 'Sara B.',
                typeId,
                teamId: null,
            });
            emailSender.send.mockRejectedValue(new Error('smtp down'));
            emailSendRepository.updateById.mockResolvedValue(
                buildSend({ status: 'failed', attempts: EmailSendMaxAttempts }),
            );

            await domain.processDueBatch();

            expect(emailSendRepository.updateById).toHaveBeenCalledWith('s1', {
                status: 'failed',
                nextAttemptAt: claimed.nextAttemptAt,
                lockedUntil: null,
                lastError: 'smtp down',
            });
        });

        it('fails a send whose template disappeared without any resolution', async () => {
            const claimed = buildSend({ attempts: 1 });
            emailSendRepository.claimDueForSendInTx.mockResolvedValue([
                claimed,
            ]);
            personDomain.getOneDetailById.mockResolvedValue({
                id: 'ep1',
                name: 'Sara B.',
                typeId,
                teamId: null,
            });
            emailTemplateDomain.getOneById.mockRejectedValue(
                new EmailTemplateNotFoundException(),
            );
            emailTemplateDomain.resolve.mockRejectedValue(
                new EmailTemplateNotFoundException(),
            );
            emailSendRepository.updateById.mockResolvedValue(
                buildSend({ status: 'failed' }),
            );

            await domain.processDueBatch();

            expect(emailSender.send).not.toHaveBeenCalled();
            expect(emailSendRepository.updateById).toHaveBeenCalledWith('s1', {
                status: 'pending',
                nextAttemptAt: expect.any(Date),
                lockedUntil: null,
                lastError: expect.any(String),
            });
        });

        it('keeps delivering the rest of the batch when one send blows up', async () => {
            const first = buildSend({ id: 's1', eventPersonId: 'ep1' });
            const second = buildSend({
                id: 's2',
                eventPersonId: 'ep2',
                recipientEmail: 'x@y.z',
            });
            emailSendRepository.claimDueForSendInTx.mockResolvedValue([
                first,
                second,
            ]);
            personDomain.getOneDetailById
                .mockRejectedValueOnce(new Error('person gone'))
                .mockResolvedValueOnce({
                    id: 'ep2',
                    name: 'Ali K.',
                    typeId,
                    teamId: null,
                });
            emailSender.send.mockResolvedValue({ success: true });
            emailSendRepository.updateById.mockResolvedValue(
                buildSend({ status: 'sent' }),
            );

            await expect(domain.processDueBatch()).resolves.toBe(2);

            expect(emailSender.send).toHaveBeenCalledTimes(1);
            expect(emailSender.send.mock.calls[0][0]).toMatchObject({
                to: 'x@y.z',
            });
            expect(emailSendRepository.updateById).toHaveBeenCalledWith(
                's1',
                expect.objectContaining({
                    status: 'pending',
                    lastError: 'person gone',
                }),
            );
            expect(emailSendRepository.updateById).toHaveBeenCalledWith(
                's2',
                expect.objectContaining({ status: 'sent' }),
            );
        });

        it('never sends nor issues a QR once the person left the stage of that kind', async () => {
            emailSendRepository.claimDueForSendInTx.mockResolvedValue([
                buildSend(),
            ]);
            personDomain.getOneDetailById.mockResolvedValue({
                id: 'ep1',
                name: 'Sara B.',
                typeId,
                teamId: null,
                stageId: 'stage-rejected',
            });
            workflowDomain.getStageById.mockResolvedValue({
                id: 'stage-rejected',
                kind: 'rejected',
            });
            emailSendRepository.updateById.mockResolvedValue(
                buildSend({ status: 'pending' }),
            );

            await domain.processDueBatch();

            expect(workflowDomain.getStageById).toHaveBeenCalledWith(
                'stage-rejected',
            );
            expect(checkinDomain.issue).not.toHaveBeenCalled();
            expect(emailSender.send).not.toHaveBeenCalled();
            expect(emailSendRepository.updateById).toHaveBeenCalledWith(
                's1',
                expect.objectContaining({
                    status: 'pending',
                    lastError: 'The person is no longer at the accepted stage',
                }),
            );
        });

        it('delivers nothing when no row is due', async () => {
            emailSendRepository.claimDueForSendInTx.mockResolvedValue([]);

            await expect(domain.processDueBatch()).resolves.toBe(0);
            expect(emailSender.send).not.toHaveBeenCalled();
        });
    });
});
