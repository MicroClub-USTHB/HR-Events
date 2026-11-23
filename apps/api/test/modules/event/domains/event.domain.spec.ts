import { DatabaseUtil } from '@common/database/utils/database.util';
import { AppUnknownException } from '@app/exceptions/app.unknown.exception';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import { EventDomain } from '@modules/event/domains/event.domain';
import type { EventPhaseRepository } from '@modules/event/repositories/event.phase.repository';
import type { EventMultiaiOutboxRepository } from '@modules/event/repositories/event.multiai-outbox.repository';
import type { EventRepository } from '@modules/event/repositories/event.repository';
import { EventArchivedException } from '@modules/event/exceptions/event.archived.exception';
import { EventInvalidDatesException } from '@modules/event/exceptions/event.invalid-dates.exception';
import { EventNotFoundException } from '@modules/event/exceptions/event.not-found.exception';
import { EventPhaseNotFoundException } from '@modules/event/exceptions/event.phase.not-found.exception';
import type { EventCreateRequestDto } from '@modules/event/dtos/request/event.create.request.dto';
import type { EventUpdateRequestDto } from '@modules/event/dtos/request/event.update.request.dto';
import type { IEvent } from '@modules/event/interfaces/event.interface';

const phaseId = '1a043186-fdd7-4d02-9bb7-9ac2f5b030db';

const event: IEvent = {
    id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
    name: 'Hackathon',
    startsAt: new Date('2026-11-01T09:00:00Z'),
    endsAt: new Date('2026-11-01T18:00:00Z'),
    location: 'USTHB',
    description: '',
    phaseId,
    createdBy: null,
    archivedAt: null,
    createdAt: new Date('2026-10-01T00:00:00Z'),
    updatedAt: new Date('2026-10-01T00:00:00Z'),
};

const createDto: EventCreateRequestDto = {
    name: event.name,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    location: event.location,
    description: '',
    phaseId,
};

describe('EventDomain', () => {
    const eventRepository = {
        findWithPaginationOffsetByStaff: vi.fn(),
        findOneById: vi.fn(),
        create: vi.fn(),
        updateById: vi.fn(),
        archiveById: vi.fn(),
    };
    const eventPhaseRepository = {
        findOneById: vi.fn(),
    };
    const multiaiOutboxRepository = {
        enqueue: vi.fn(),
    };
    const domain = new EventDomain(
        eventRepository as unknown as EventRepository,
        eventPhaseRepository as unknown as EventPhaseRepository,
        new DatabaseUtil(),
        multiaiOutboxRepository as unknown as EventMultiaiOutboxRepository,
    );

    beforeEach(() => {
        vi.resetAllMocks();
    });

    describe('getListOffsetByStaff', () => {
        it('passes the page and the options to the repository', async () => {
            const params: IPaginationOffsetParams = {
                page: 2,
                pageSize: 10,
                limit: 10,
                offset: 10,
            };
            const options = {
                includeArchived: true,
                phaseId,
                search: 'hack',
            };
            eventRepository.findWithPaginationOffsetByStaff.mockResolvedValue({
                data: [event],
                total: 1,
                page: 2,
                pageSize: 10,
            });

            await expect(
                domain.getListOffsetByStaff(params, options),
            ).resolves.toStrictEqual({
                data: [event],
                total: 1,
                page: 2,
                pageSize: 10,
            });
            expect(
                eventRepository.findWithPaginationOffsetByStaff,
            ).toHaveBeenCalledWith(params, options);
        });
    });

    describe('getOneById', () => {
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
    });

    describe('create', () => {
        it('rejects an event that ends before it starts', async () => {
            const dto = {
                ...createDto,
                endsAt: new Date('2026-11-01T08:00:00Z'),
            };

            await expect(domain.create(dto, null)).rejects.toBeInstanceOf(
                EventInvalidDatesException,
            );
            expect(eventRepository.create).not.toHaveBeenCalled();
        });

        it('accepts an event that ends exactly when it starts', async () => {
            const dto = { ...createDto, endsAt: createDto.startsAt };
            eventPhaseRepository.findOneById.mockResolvedValue({ id: phaseId });
            eventRepository.create.mockResolvedValue(event);

            await expect(domain.create(dto, null)).resolves.toBe(event);
            expect(eventRepository.create).toHaveBeenCalledWith(dto, null);
        });

        it('creates an event without a phase and skips the phase lookup', async () => {
            const { phaseId: _omitted, ...withoutPhase } = createDto;
            eventRepository.create.mockResolvedValue({
                ...event,
                phaseId: null,
            });

            await expect(
                domain.create(withoutPhase, null),
            ).resolves.toMatchObject({ phaseId: null });
            expect(eventPhaseRepository.findOneById).not.toHaveBeenCalled();
        });

        it('rejects a create for a phase that does not exist', async () => {
            eventPhaseRepository.findOneById.mockResolvedValue(null);

            await expect(domain.create(createDto, null)).rejects.toBeInstanceOf(
                EventPhaseNotFoundException,
            );
            expect(eventRepository.create).not.toHaveBeenCalled();
        });

        it('maps a foreign key violation to EventPhaseNotFoundException', async () => {
            eventPhaseRepository.findOneById.mockResolvedValue({ id: phaseId });
            eventRepository.create.mockRejectedValue({ code: '23503' });

            await expect(
                domain.create(createDto, 'user-1'),
            ).rejects.toBeInstanceOf(EventPhaseNotFoundException);
        });

        it('wraps every other repository error in AppUnknownException', async () => {
            eventPhaseRepository.findOneById.mockResolvedValue({ id: phaseId });
            eventRepository.create.mockRejectedValue(new Error('boom'));

            await expect(domain.create(createDto, null)).rejects.toBeInstanceOf(
                AppUnknownException,
            );
        });

        it('queues the new event for MultiAi exactly once', async () => {
            eventPhaseRepository.findOneById.mockResolvedValue({ id: phaseId });
            eventRepository.create.mockResolvedValue(event);

            await domain.create(createDto, null);

            expect(multiaiOutboxRepository.enqueue).toHaveBeenCalledTimes(1);
            expect(multiaiOutboxRepository.enqueue).toHaveBeenCalledWith(
                event.id,
            );
        });

        it('still returns the event when queueing for MultiAi fails', async () => {
            eventPhaseRepository.findOneById.mockResolvedValue({ id: phaseId });
            eventRepository.create.mockResolvedValue(event);
            multiaiOutboxRepository.enqueue.mockRejectedValue(
                new Error('db down'),
            );

            await expect(domain.create(createDto, null)).resolves.toBe(event);
        });

        it('does not queue anything when the create is rejected', async () => {
            await expect(
                domain.create({ ...createDto, endsAt: new Date(0) }, null),
            ).rejects.toThrow();

            expect(multiaiOutboxRepository.enqueue).not.toHaveBeenCalled();
        });

        it('creates a valid event through the repository with the creator', async () => {
            eventPhaseRepository.findOneById.mockResolvedValue({ id: phaseId });
            eventRepository.create.mockResolvedValue(event);

            await expect(domain.create(createDto, 'user-1')).resolves.toBe(
                event,
            );
            expect(eventRepository.create).toHaveBeenCalledWith(
                createDto,
                'user-1',
            );
        });
    });

    describe('update', () => {
        const updateDto: EventUpdateRequestDto = { name: 'New name' };

        it('throws EventNotFoundException when the event is missing', async () => {
            eventRepository.findOneById.mockResolvedValue(null);

            await expect(
                domain.update(event.id, updateDto),
            ).rejects.toBeInstanceOf(EventNotFoundException);
        });

        it('throws EventArchivedException when the event is archived', async () => {
            eventRepository.findOneById.mockResolvedValue({
                ...event,
                archivedAt: new Date('2026-10-02T00:00:00Z'),
            });

            await expect(
                domain.update(event.id, updateDto),
            ).rejects.toBeInstanceOf(EventArchivedException);
        });

        it('rejects merged dates that end before they start', async () => {
            eventRepository.findOneById.mockResolvedValue(event);

            await expect(
                domain.update(event.id, {
                    endsAt: new Date('2026-11-01T08:00:00Z'),
                }),
            ).rejects.toBeInstanceOf(EventInvalidDatesException);
            expect(eventRepository.updateById).not.toHaveBeenCalled();
        });

        it('rejects a start that moves past the current end', async () => {
            eventRepository.findOneById.mockResolvedValue(event);

            await expect(
                domain.update(event.id, {
                    startsAt: new Date('2026-11-01T19:00:00Z'),
                }),
            ).rejects.toBeInstanceOf(EventInvalidDatesException);
            expect(eventRepository.updateById).not.toHaveBeenCalled();
        });

        it('accepts a partial update that sets the end at the current start', async () => {
            const updated = { ...event, endsAt: event.startsAt };
            eventRepository.findOneById.mockResolvedValue(event);
            eventRepository.updateById.mockResolvedValue(updated);

            await expect(
                domain.update(event.id, { endsAt: event.startsAt }),
            ).resolves.toBe(updated);
        });

        it('accepts a partial update that sets the start at the current end', async () => {
            const updated = { ...event, startsAt: event.endsAt };
            eventRepository.findOneById.mockResolvedValue(event);
            eventRepository.updateById.mockResolvedValue(updated);

            await expect(
                domain.update(event.id, { startsAt: event.endsAt }),
            ).resolves.toBe(updated);
        });

        it('accepts a phase change only when the phase exists', async () => {
            eventRepository.findOneById.mockResolvedValue(event);
            eventPhaseRepository.findOneById.mockResolvedValue({ id: phaseId });
            eventRepository.updateById.mockResolvedValue(event);

            await domain.update(event.id, { phaseId });

            expect(eventRepository.updateById).toHaveBeenCalledWith(
                event.id,
                expect.objectContaining({ phaseId }),
            );
        });

        it('rejects a phase change for a phase that does not exist', async () => {
            eventRepository.findOneById.mockResolvedValue(event);
            eventPhaseRepository.findOneById.mockResolvedValue(null);

            await expect(
                domain.update(event.id, { phaseId }),
            ).rejects.toBeInstanceOf(EventPhaseNotFoundException);
        });

        it('throws EventArchivedException when another archiver won the race', async () => {
            eventRepository.findOneById.mockResolvedValue(event);
            eventRepository.updateById.mockResolvedValue(null);

            await expect(
                domain.update(event.id, updateDto),
            ).rejects.toBeInstanceOf(EventArchivedException);
        });

        it('updates the event through the repository', async () => {
            eventRepository.findOneById.mockResolvedValue(event);
            eventRepository.updateById.mockResolvedValue(event);

            await expect(domain.update(event.id, updateDto)).resolves.toBe(
                event,
            );
            expect(eventRepository.updateById).toHaveBeenCalledWith(
                event.id,
                expect.objectContaining({ name: 'New name' }),
            );
        });

        it('keeps the description when the patch omits it', async () => {
            eventRepository.findOneById.mockResolvedValue(event);
            eventRepository.updateById.mockResolvedValue(event);

            await domain.update(event.id, { name: 'New name' });

            const data = eventRepository.updateById.mock.calls[0][1];
            expect(data.description).toBeUndefined();
            expect(data.phaseId).toBeUndefined();
        });
    });

    describe('archive', () => {
        it('throws EventNotFoundException when the event is missing', async () => {
            eventRepository.findOneById.mockResolvedValue(null);

            await expect(domain.archive(event.id)).rejects.toBeInstanceOf(
                EventNotFoundException,
            );
        });

        it('throws EventArchivedException when the event is already archived', async () => {
            eventRepository.findOneById.mockResolvedValue({
                ...event,
                archivedAt: new Date('2026-10-02T00:00:00Z'),
            });

            await expect(domain.archive(event.id)).rejects.toBeInstanceOf(
                EventArchivedException,
            );
        });

        it('throws EventArchivedException when another archiver won the race', async () => {
            eventRepository.findOneById.mockResolvedValue(event);
            eventRepository.archiveById.mockResolvedValue(null);

            await expect(domain.archive(event.id)).rejects.toBeInstanceOf(
                EventArchivedException,
            );
        });

        it('archives the event through the repository', async () => {
            const archived = {
                ...event,
                archivedAt: new Date('2026-10-02T00:00:00Z'),
            };
            eventRepository.findOneById.mockResolvedValue(event);
            eventRepository.archiveById.mockResolvedValue(archived);

            await expect(domain.archive(event.id)).resolves.toBe(archived);
        });
    });
});
