import type { IEmailAttachment } from '@common/email/interfaces/email.interface';
import {
    EmailQrContentId,
    EmailQrFilename,
} from '@modules/email/constants/email.constant';
import type { EmailDeliveryDto } from '@modules/email/dtos/email.send.dto';
import type { IEmailSend } from '@modules/email/interfaces/email.send.interface';
import { EmailSendUtil } from '@modules/email/utils/email.send.util';
import { EnumWorkflowStageKind } from '@modules/workflow/enums/workflow.stage-kind.enum';

const dates = {
    createdAt: new Date('2026-12-01T00:00:00Z'),
    updatedAt: new Date('2026-12-02T00:00:00Z'),
};

function buildSend(overrides: Partial<IEmailSend> = {}): IEmailSend {
    return {
        id: 's1',
        eventId: 'e1',
        eventPersonId: 'ep1',
        kind: 'accepted',
        templateId: 't1',
        recipientEmail: 'a@b.c',
        recipientName: 'Sara B.',
        idempotencyKey: 'ep1:accepted',
        status: 'pending',
        attempts: 0,
        nextAttemptAt: new Date('2026-12-03T00:00:00Z'),
        lockedUntil: null,
        lastError: null,
        sentAt: null,
        createdBy: 'staff-1',
        ...dates,
        ...overrides,
    };
}

describe('EmailSendUtil', () => {
    const util = new EmailSendUtil();

    describe('mapDto', () => {
        it('maps a send row to the wire shape', () => {
            const send = buildSend({
                status: 'sent',
                sentAt: new Date('2026-12-04T00:00:00Z'),
                lastError: null,
            });

            expect(util.mapDto(send)).toEqual<EmailDeliveryDto>({
                id: 's1',
                eventId: 'e1',
                eventPersonId: 'ep1',
                kind: 'accepted',
                status: 'sent',
                attempts: 0,
                recipientEmail: 'a@b.c',
                recipientName: 'Sara B.',
                errorSummary: null,
                sentAt: '2026-12-04T00:00:00.000Z',
                createdBy: 'staff-1',
                createdAt: '2026-12-01T00:00:00.000Z',
                updatedAt: '2026-12-02T00:00:00.000Z',
            });
        });

        it('keeps the last error and nulls an absent sentAt', () => {
            const dto = util.mapDto(buildSend({ lastError: 'boom' }));

            expect(dto.errorSummary).toBe('boom');
            expect(dto.sentAt).toBeNull();
        });
    });

    describe('idempotencyKey', () => {
        it.each([
            ['ep1', 'accepted' as const, 'ep1:accepted'],
            ['ep2', 'waitlisted' as const, 'ep2:waitlisted'],
            ['ep3', 'rejected' as const, 'ep3:rejected'],
        ])(
            'builds one key per event person and kind from %s',
            (eventPersonId, kind, expected) => {
                expect(util.idempotencyKey(eventPersonId, kind)).toBe(expected);
            },
        );
    });

    describe('stageKindOfEmailKind', () => {
        it.each([
            ['accepted' as const, EnumWorkflowStageKind.accepted],
            ['waitlisted' as const, EnumWorkflowStageKind.waitlisted],
            ['rejected' as const, EnumWorkflowStageKind.rejected],
        ])('maps %s to its stage kind', (kind, expected) => {
            expect(util.stageKindOfEmailKind(kind)).toBe(expected);
        });
    });

    describe('backoffSeconds', () => {
        it.each([
            [1, 60],
            [2, 120],
            [3, 240],
            [4, 480],
            [5, 960],
        ])('doubles per attempt (%s -> %s)', (attempts, expected) => {
            expect(util.backoffSeconds(attempts)).toBe(expected);
        });
    });

    describe('insertQrImage', () => {
        it('swaps every QR placeholder for the inline image', () => {
            const html = '<p>[QR code]</p><span>[QR code]</span>';

            expect(util.insertQrImage(html)).toBe(
                '<p><img src="cid:hr-events-qr" alt="QR code" /></p><span><img src="cid:hr-events-qr" alt="QR code" /></span>',
            );
        });

        it('leaves a body without a placeholder untouched', () => {
            expect(util.insertQrImage('<p>hello</p>')).toBe('<p>hello</p>');
        });
    });

    describe('qrAttachment', () => {
        it('decodes a PNG data URL into the inline attachment', () => {
            const dataUrl = 'data:image/png;base64,AAEC';

            expect(util.qrAttachment(dataUrl)).toEqual<IEmailAttachment>({
                filename: EmailQrFilename,
                content: Buffer.from([0, 1, 2]),
                contentType: 'image/png',
                contentId: EmailQrContentId,
            });
        });

        it('reads the mime type of the data URL', () => {
            expect(
                util.qrAttachment('data:image/jpeg;base64,AAEC').contentType,
            ).toBe('image/jpeg');
        });

        it('falls back to an empty png buffer on a malformed data URL', () => {
            const attachment = util.qrAttachment('not-a-data-url');
            expect(attachment.filename).toBe(EmailQrFilename);
            expect(attachment.contentType).toBe('image/png');
            expect(attachment.contentId).toBe(EmailQrContentId);
            expect((attachment.content as Buffer).length).toBe(0);
        });
    });
});
