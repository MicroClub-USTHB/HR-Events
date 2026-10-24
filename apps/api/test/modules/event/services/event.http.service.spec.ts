import type { PaginationService } from '@common/pagination/services/pagination.service';
import type { EventDomain } from '@modules/event/domains/event.domain';
import { EventHttpService } from '@modules/event/services/event.http.service';
import { EventUtil } from '@modules/event/utils/event.util';
import type { IEvent } from '@modules/event/interfaces/event.interface';

describe('EventHttpService', () => {
    const eventDomain = { getListOffsetByStaff: vi.fn() };
    const paginationService = {
        offset: vi
            .fn()
            .mockReturnValue({ page: 2, pageSize: 10, limit: 10, offset: 10 }),
    };
    const service = new EventHttpService(
        eventDomain as unknown as EventDomain,
        new EventUtil(),
        paginationService as unknown as PaginationService,
    );

    it('maps the domain page to response DTOs and keeps the page metadata', async () => {
        const event = {
            id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            name: 'Stand',
            startsAt: new Date('2026-11-01T09:00:00Z'),
            endsAt: new Date('2026-11-01T18:00:00Z'),
            location: 'USTHB',
            description: '',
            isTeamBased: false,
            discordInviteUrl: null,
            registrationStatus: 'draft',
            archivedAt: null,
            createdAt: new Date(),
            updatedAt: new Date(),
        } as IEvent;
        eventDomain.getListOffsetByStaff.mockResolvedValue({
            data: [event],
            total: 11,
            page: 2,
            pageSize: 10,
        });

        const result = await service.getListOffsetByStaff({
            page: 2,
            pageSize: 10,
            includeArchived: false,
        });

        expect(result).toMatchObject({ total: 11, page: 2, pageSize: 10 });
        expect(result.data[0]?.startsAt).toBe('2026-11-01T09:00:00.000Z');
    });
});
