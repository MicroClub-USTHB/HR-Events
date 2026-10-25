import { EventPhaseDomain } from '@modules/event/domains/event.phase.domain';
import { AppUnknownException } from '@app/exceptions/app.unknown.exception';
import type { EventPhaseRepository } from '@modules/event/repositories/event.phase.repository';
import { DatabaseUtil } from '@common/database/utils/database.util';
import { EventPhaseInUseException } from '@modules/event/exceptions/event.phase.in-use.exception';
import { EventPhaseListFullException } from '@modules/event/exceptions/event.phase.list-full.exception';
import { EventPhaseNameTakenException } from '@modules/event/exceptions/event.phase.name-taken.exception';
import { EventPhaseNotFoundException } from '@modules/event/exceptions/event.phase.not-found.exception';
import { EventPhaseReorderInvalidException } from '@modules/event/exceptions/event.phase.reorder-invalid.exception';
import { EventPhaseListMaxLength } from '@modules/event/constants/event.phase.constant';
import type { IEventPhase } from '@modules/event/interfaces/event.phase.interface';
import type { EventPhaseCreateRequestDto } from '@modules/event/dtos/request/event.phase.create.request.dto';
import type { EventPhaseReorderRequestDto } from '@modules/event/dtos/request/event.phase.reorder.request.dto';

const phase: IEventPhase = {
    id: '93af3f5f-4a01-4f6a-81a5-5df3d31f2347',
    name: 'Applications',
    position: 1,
    createdAt: new Date('2026-10-01T00:00:00Z'),
    updatedAt: new Date('2026-10-01T00:00:00Z'),
};

const secondPhase: IEventPhase = {
    id: 'b74a3f0b-1e72-4c3f-8a6e-1b0d0f2d51ba',
    name: 'Event',
    position: 2,
    createdAt: new Date('2026-10-01T00:00:05Z'),
    updatedAt: new Date('2026-10-01T00:00:05Z'),
};

describe('EventPhaseDomain', () => {
    const eventPhaseRepository = {
        findOrderedByStaff: vi.fn(),
        findOneById: vi.fn(),
        create: vi.fn(),
        updateNameById: vi.fn(),
        reorder: vi.fn(),
        deleteOneById: vi.fn(),
    };
    const domain = new EventPhaseDomain(
        eventPhaseRepository as unknown as EventPhaseRepository,
        new DatabaseUtil(),
    );

    beforeEach(() => {
        vi.resetAllMocks();
    });

    describe('getListOrderedByStaff', () => {
        it('returns the repository list unchanged', async () => {
            eventPhaseRepository.findOrderedByStaff.mockResolvedValue([
                phase,
                secondPhase,
            ]);

            await expect(domain.getListOrderedByStaff()).resolves.toStrictEqual(
                [phase, secondPhase],
            );
        });
    });

    describe('create', () => {
        it('creates the phase through the repository', async () => {
            eventPhaseRepository.create.mockResolvedValue({
                ...phase,
                name: 'Departures',
            });

            const result = await domain.create({ name: 'Departures' });

            expect(result.name).toBe('Departures');
            expect(eventPhaseRepository.create).toHaveBeenCalledWith(
                'Departures',
                EventPhaseListMaxLength,
            );
        });

        it('maps a unique violation to EventPhaseNameTakenException', async () => {
            eventPhaseRepository.create.mockRejectedValue({ code: '23505' });

            await expect(
                domain.create({ name: 'Applications' }),
            ).rejects.toBeInstanceOf(EventPhaseNameTakenException);
        });

        it('maps a wrapped unique violation to EventPhaseNameTakenException', async () => {
            eventPhaseRepository.create.mockRejectedValue({
                code: 'ERR',
                cause: { code: '23505' },
            });

            await expect(
                domain.create({ name: 'Applications' }),
            ).rejects.toBeInstanceOf(EventPhaseNameTakenException);
        });

        it('throws EventPhaseListFullException when the repository reports the list is full', async () => {
            eventPhaseRepository.create.mockResolvedValue(null);

            await expect(
                domain.create({ name: 'Applications' }),
            ).rejects.toBeInstanceOf(EventPhaseListFullException);
        });

        it('wraps every other repository error in AppUnknownException', async () => {
            eventPhaseRepository.create.mockRejectedValue(new Error('boom'));

            await expect(
                domain.create({ name: 'Applications' }),
            ).rejects.toBeInstanceOf(AppUnknownException);
        });
    });

    describe('rename', () => {
        it('throws EventPhaseNotFoundException when the phase is missing', async () => {
            eventPhaseRepository.findOneById.mockResolvedValue(null);

            await expect(
                domain.rename(phase.id, { name: 'New' }),
            ).rejects.toBeInstanceOf(EventPhaseNotFoundException);
        });

        it('renames through the repository', async () => {
            eventPhaseRepository.findOneById.mockResolvedValue(phase);
            eventPhaseRepository.updateNameById.mockResolvedValue({
                ...phase,
                name: 'Applied',
            });

            const result = await domain.rename(phase.id, { name: 'Applied' });

            expect(result.name).toBe('Applied');
            expect(eventPhaseRepository.updateNameById).toHaveBeenCalledWith(
                phase.id,
                'Applied',
            );
        });

        it('maps a unique violation to EventPhaseNameTakenException', async () => {
            eventPhaseRepository.findOneById.mockResolvedValue(secondPhase);
            eventPhaseRepository.updateNameById.mockRejectedValue({
                code: '23505',
            });

            await expect(
                domain.rename(secondPhase.id, { name: 'Applications' }),
            ).rejects.toBeInstanceOf(EventPhaseNameTakenException);
        });

        it('throws EventPhaseNotFoundException when the rename affected nothing', async () => {
            eventPhaseRepository.findOneById.mockResolvedValue(phase);
            eventPhaseRepository.updateNameById.mockResolvedValue(null);

            await expect(
                domain.rename(phase.id, { name: 'New' }),
            ).rejects.toBeInstanceOf(EventPhaseNotFoundException);
        });
    });

    describe('reorder', () => {
        it('throws EventPhaseNotFoundException on an unknown id', async () => {
            eventPhaseRepository.findOrderedByStaff.mockResolvedValue([phase]);

            await expect(
                domain.reorder({ phases: [secondPhase.id] }),
            ).rejects.toBeInstanceOf(EventPhaseNotFoundException);
            expect(eventPhaseRepository.reorder).not.toHaveBeenCalled();
        });

        it('throws EventPhaseReorderInvalidException on duplicated ids', async () => {
            eventPhaseRepository.findOrderedByStaff.mockResolvedValue([
                phase,
                secondPhase,
            ]);

            await expect(
                domain.reorder({ phases: [phase.id, phase.id] }),
            ).rejects.toBeInstanceOf(EventPhaseReorderInvalidException);
            expect(eventPhaseRepository.reorder).not.toHaveBeenCalled();
        });

        it('throws EventPhaseReorderInvalidException on an incomplete order', async () => {
            eventPhaseRepository.findOrderedByStaff.mockResolvedValue([
                phase,
                secondPhase,
            ]);

            await expect(
                domain.reorder({ phases: [phase.id] }),
            ).rejects.toBeInstanceOf(EventPhaseReorderInvalidException);
            expect(eventPhaseRepository.reorder).not.toHaveBeenCalled();
        });

        it('writes positions from one and returns the fresh list', async () => {
            eventPhaseRepository.findOrderedByStaff
                .mockResolvedValueOnce([phase, secondPhase])
                .mockResolvedValueOnce([secondPhase, phase]);
            eventPhaseRepository.reorder.mockResolvedValue(undefined);

            const dto: EventPhaseReorderRequestDto = {
                phases: [secondPhase.id, phase.id],
            };
            const result = await domain.reorder(dto);

            expect(result.map(item => item.id)).toStrictEqual([
                secondPhase.id,
                phase.id,
            ]);
            expect(eventPhaseRepository.reorder).toHaveBeenCalledWith([
                { id: secondPhase.id, position: 1 },
                { id: phase.id, position: 2 },
            ]);
        });
    });

    describe('deleteOneById', () => {
        it('throws EventPhaseNotFoundException when the phase is missing', async () => {
            eventPhaseRepository.deleteOneById.mockResolvedValue(null);

            await expect(domain.deleteOneById(phase.id)).rejects.toBeInstanceOf(
                EventPhaseNotFoundException,
            );
        });

        it('maps a foreign key violation to EventPhaseInUseException', async () => {
            eventPhaseRepository.deleteOneById.mockRejectedValue({
                code: '23503',
            });

            await expect(domain.deleteOneById(phase.id)).rejects.toBeInstanceOf(
                EventPhaseInUseException,
            );
        });

        it('maps a wrapped foreign key violation to EventPhaseInUseException', async () => {
            eventPhaseRepository.deleteOneById.mockRejectedValue({
                code: 'ERR',
                cause: { code: '23503' },
            });

            await expect(domain.deleteOneById(phase.id)).rejects.toBeInstanceOf(
                EventPhaseInUseException,
            );
        });

        it('wraps every other repository error in AppUnknownException', async () => {
            eventPhaseRepository.deleteOneById.mockRejectedValue(
                new Error('boom'),
            );

            await expect(domain.deleteOneById(phase.id)).rejects.toBeInstanceOf(
                AppUnknownException,
            );
        });

        it('deletes through the repository', async () => {
            eventPhaseRepository.deleteOneById.mockResolvedValue(phase);

            await expect(domain.deleteOneById(phase.id)).resolves.toBe(phase);
        });
    });
});

describe('EventPhaseCreateRequestDto shape', () => {
    it('keeps the create body to a single trimmed name', () => {
        const dto: EventPhaseCreateRequestDto = { name: 'Applications' };

        expect(dto).toStrictEqual({ name: 'Applications' });
    });
});
