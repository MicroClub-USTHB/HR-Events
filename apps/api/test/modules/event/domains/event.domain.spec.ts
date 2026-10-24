import { EventDomain } from '@modules/event/domains/event.domain';
import type { EventCreateRequestDto } from '@modules/event/dtos/request/event.create.request.dto';
import { EventInvalidDatesException } from '@modules/event/exceptions/event.invalid-dates.exception';
import { EventNotFoundException } from '@modules/event/exceptions/event.not-found.exception';
import type { IEvent } from '@modules/event/interfaces/event.interface';
import type { EventRepository } from '@modules/event/repositories/event.repository';

const event: IEvent = {
    id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
    name: 'Hackathon',
    startsAt: new Date('2026-11-01T09:00:00Z'),
    endsAt: new Date('2026-11-01T18:00:00Z'),
    location: 'USTHB',
    description: '',
    isTeamBased: true,
    discordInviteUrl: null,
    registrationStatus: 'draft' as IEvent['registrationStatus'],
    archivedAt: null,
    createdAt: new Date('2026-10-01T00:00:00Z'),
    updatedAt: new Date('2026-10-01T00:00:00Z'),
};

const createDto: EventCreateRequestDto = {
    name: event.name,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    location: event.location,
    description: event.description,
    isTeamBased: event.isTeamBased,
};

describe('EventDomain', () => {
    const eventRepository = {
        findWithPaginationOffsetByStaff: vi.fn(),
        findOneById: vi.fn(),
        create: vi.fn(),
    };
    const domain = new EventDomain(
        eventRepository as unknown as EventRepository,
    );

    beforeEach(() => {
        vi.resetAllMocks();
    });

    it('returns the event when it exists', async () => {
        eventRepository.findOneById.mockResolvedValue(event);

        await expect(domain.getOneById(event.id)).resolves.toBe(event);
    });

    it('throws EventNotFoundException when the event is missing', async () => {
        eventRepository.findOneById.mockResolvedValue(null);

        await expect(domain.getOneById(event.id)).rejects.toBeInstanceOf(
            EventNotFoundException,
        );
    });

    it('rejects an event that ends before it starts', async () => {
        const dto = { ...createDto, endsAt: new Date('2026-11-01T08:00:00Z') };

        await expect(domain.create(dto)).rejects.toBeInstanceOf(
            EventInvalidDatesException,
        );
        expect(eventRepository.create).not.toHaveBeenCalled();
    });

    it('creates a valid event through the repository', async () => {
        eventRepository.create.mockResolvedValue(event);

        await expect(domain.create(createDto)).resolves.toBe(event);
        expect(eventRepository.create).toHaveBeenCalledWith(createDto);
    });
});
