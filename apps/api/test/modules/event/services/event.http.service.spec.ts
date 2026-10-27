import type { PaginationService } from '@common/pagination/services/pagination.service';
import { EventDomain } from '@modules/event/domains/event.domain';
import { EventHttpService } from '@modules/event/services/event.http.service';
import { EventUtil } from '@modules/event/utils/event.util';
import type { IEvent } from '@modules/event/interfaces/event.interface';
import type { EventCreateRequestDto } from '@modules/event/dtos/request/event.create.request.dto';

const event: IEvent = {
    id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
    name: 'Stand',
    startsAt: new Date('2026-11-01T09:00:00Z'),
    endsAt: new Date('2026-11-01T18:00:00Z'),
    location: 'USTHB',
    description: '',
    phaseId: null,
    createdBy: null,
    archivedAt: null,
    createdAt: new Date('2026-10-01T00:00:00Z'),
    updatedAt: new Date('2026-10-01T00:00:00Z'),
};

describe('EventHttpService', () => {
    const eventDomain = {
        getListOffsetByStaff: vi.fn(),
        getOneById: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        archive: vi.fn(),
    };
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

    beforeEach(() => {
        vi.resetAllMocks();
    });

    it('maps the domain page to response DTOs and keeps the page metadata', async () => {
        eventDomain.getListOffsetByStaff.mockResolvedValue({
            data: [event],
            total: 11,
            page: 2,
            pageSize: 10,
        });
        paginationService.offset.mockReturnValue({
            page: 2,
            pageSize: 10,
            limit: 10,
            offset: 10,
        });

        const result = await service.getListOffsetByStaff({
            page: 2,
            pageSize: 10,
            includeArchived: true,
            search: 'stand',
        });

        expect(result).toMatchObject({ total: 11, page: 2, pageSize: 10 });
        expect(result.data[0]?.startsAt).toBe('2026-11-01T09:00:00.000Z');
        expect(eventDomain.getListOffsetByStaff).toHaveBeenCalledWith(
            { page: 2, pageSize: 10, limit: 10, offset: 10 },
            { includeArchived: true, phaseId: undefined, search: 'stand' },
        );
    });

    it('returns one event mapped to a DTO', async () => {
        eventDomain.getOneById.mockResolvedValue(event);

        const result = await service.getOneById({
            id: event.id,
        });

        expect(result).toStrictEqual({
            data: {
                id: event.id,
                name: 'Stand',
                startsAt: '2026-11-01T09:00:00.000Z',
                endsAt: '2026-11-01T18:00:00.000Z',
                location: 'USTHB',
                description: '',
                phaseId: null,
                createdBy: null,
                archivedAt: null,
            },
        });
    });

    it('forwards the create body and the creator', async () => {
        eventDomain.create.mockResolvedValue(event);
        const dto: EventCreateRequestDto = {
            name: 'Stand',
            startsAt: event.startsAt,
            endsAt: event.endsAt,
            location: 'USTHB',
            description: '',
            phaseId: '1a043186-fdd7-4d02-9bb7-9ac2f5b030db',
        };

        await service.create(dto, 'user-1');

        expect(eventDomain.create).toHaveBeenCalledWith(dto, 'user-1');
    });

    it('forwards the update patch', async () => {
        eventDomain.update.mockResolvedValue(event);

        await service.update({ id: event.id }, { name: 'New' });

        expect(eventDomain.update).toHaveBeenCalledWith(event.id, {
            name: 'New',
        });
    });

    it('forwards the archive', async () => {
        const archived = {
            ...event,
            archivedAt: new Date('2026-10-02T00:00:00Z'),
        };
        eventDomain.archive.mockResolvedValue(archived);

        const result = await service.archive({ id: event.id });

        expect(result.data.archivedAt).toBe('2026-10-02T00:00:00.000Z');
        expect(eventDomain.archive).toHaveBeenCalledWith(event.id);
    });
});
