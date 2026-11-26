import type { PaginationService } from '@common/pagination/services/pagination.service';
import type { EmailDeliveryDto } from '@modules/email/dtos/email.send.dto';
import type { EmailDeliveryListRequestDto } from '@modules/email/dtos/request/email.delivery.list.request.dto';
import type { EmailSendRequestDto } from '@modules/email/dtos/request/email.send.request.dto';
import type { EmailSendDomain } from '@modules/email/domains/email.send.domain';
import type { IEmailSend } from '@modules/email/interfaces/email.send.interface';
import { EmailSendHttpService } from '@modules/email/services/email.send.http.service';
import { EmailSendUtil } from '@modules/email/utils/email.send.util';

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

describe('EmailSendHttpService', () => {
    const emailSendDomain = {
        getPreview: vi.fn(),
        queueSend: vi.fn(),
        getListOffsetByStaff: vi.fn(),
        resendOne: vi.fn(),
        resendFailed: vi.fn(),
    };
    const paginationService = {
        offset: vi.fn(query => ({
            page: query.page,
            pageSize: query.pageSize,
            limit: query.pageSize,
            offset: (query.page - 1) * query.pageSize,
        })),
    };
    const service = new EmailSendHttpService(
        emailSendDomain as unknown as EmailSendDomain,
        new EmailSendUtil(),
        paginationService as unknown as PaginationService,
    );

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('returns the preview of a send', async () => {
        const preview = {
            eligibleCount: 3,
            sampleSubject: 'You are in',
            sampleHtml: '<p>hi</p>',
        };
        emailSendDomain.getPreview.mockResolvedValue(preview);
        const dto: EmailSendRequestDto = {
            eventId: 'e1',
            workflowId: 'w1',
            kind: 'accepted',
        };

        await expect(service.getPreview(dto)).resolves.toEqual({
            data: preview,
        });
        expect(emailSendDomain.getPreview).toHaveBeenCalledWith(dto);
    });

    it('returns the queueing outcome with the author', async () => {
        const result = { queued: 2, alreadySent: 1, skippedStaff: 0 };
        emailSendDomain.queueSend.mockResolvedValue(result);
        const dto: EmailSendRequestDto = {
            eventId: 'e1',
            workflowId: 'w1',
            kind: 'accepted',
        };

        await expect(service.queueSend(dto, 'staff-1')).resolves.toEqual({
            data: result,
        });
        expect(emailSendDomain.queueSend).toHaveBeenCalledWith(dto, 'staff-1');
    });

    it('lists the deliveries of an event as DTOs with pagination kept', async () => {
        emailSendDomain.getListOffsetByStaff.mockResolvedValue({
            data: [buildSend({ status: 'sent' })],
            total: 1,
            page: 2,
            pageSize: 20,
        });
        const query: EmailDeliveryListRequestDto = {
            eventId: 'e1',
            page: 2,
            pageSize: 20,
        };

        await expect(service.getListOffsetByStaff(query)).resolves.toEqual({
            data: [
                {
                    id: 's1',
                    eventId: 'e1',
                    eventPersonId: 'ep1',
                    kind: 'accepted',
                    status: 'sent',
                    attempts: 0,
                    recipientEmail: 'a@b.c',
                    recipientName: 'Sara B.',
                    errorSummary: null,
                    sentAt: null,
                    createdBy: 'staff-1',
                    createdAt: '2026-12-01T00:00:00.000Z',
                    updatedAt: '2026-12-02T00:00:00.000Z',
                } satisfies EmailDeliveryDto,
            ],
            total: 1,
            page: 2,
            pageSize: 20,
        });
        expect(emailSendDomain.getListOffsetByStaff).toHaveBeenCalledWith(
            { page: 2, pageSize: 20, limit: 20, offset: 20 },
            { eventId: 'e1', status: undefined, kind: undefined },
        );
    });

    it('maps a re-queued send to the wire shape', async () => {
        emailSendDomain.resendOne.mockResolvedValue(
            buildSend({ status: 'pending', attempts: 0 }),
        );

        await expect(service.resendOne({ id: 's1' })).resolves.toEqual({
            data: expect.objectContaining({ status: 'pending' }),
        });
        expect(emailSendDomain.resendOne).toHaveBeenCalledWith('s1');
    });

    it('returns the resend-failed outcome', async () => {
        const result = { resent: 2, skipped: 1 };
        emailSendDomain.resendFailed.mockResolvedValue(result);
        const dto = { eventId: 'e1', kind: 'accepted' as const };

        await expect(service.resendFailed(dto)).resolves.toEqual({
            data: result,
        });
        expect(emailSendDomain.resendFailed).toHaveBeenCalledWith(dto);
    });
});
