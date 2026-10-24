import { EventPhaseDomain } from '@modules/event/domains/event.phase.domain';
import { EventPhaseHttpService } from '@modules/event/services/event.phase.http.service';
import { EventPhaseUtil } from '@modules/event/utils/event.phase.util';
import type { IEventPhase } from '@modules/event/interfaces/event.phase.interface';

const phase: IEventPhase = {
    id: '93af3f5f-4a01-4f6a-81a5-5df3d31f2347',
    name: 'Applications',
    position: 1,
    createdAt: new Date('2026-10-01T00:00:00Z'),
    updatedAt: new Date('2026-10-01T00:00:00Z'),
};

describe('EventPhaseHttpService', () => {
    const eventPhaseDomain = {
        getListOrderedByStaff: vi.fn(),
        create: vi.fn(),
        rename: vi.fn(),
        reorder: vi.fn(),
        deleteOneById: vi.fn(),
    };
    const service = new EventPhaseHttpService(
        eventPhaseDomain as unknown as EventPhaseDomain,
        new EventPhaseUtil(),
    );

    beforeEach(() => {
        vi.resetAllMocks();
    });

    it('returns the ordered phase list', async () => {
        eventPhaseDomain.getListOrderedByStaff.mockResolvedValue([phase]);

        const result = await service.getListByStaff();

        expect(result).toStrictEqual({
            data: [{ id: phase.id, name: phase.name, position: 1 }],
        });
    });

    it('returns the created phase', async () => {
        eventPhaseDomain.create.mockResolvedValue(phase);

        const result = await service.create({ name: 'Applications' });

        expect(result.data).toStrictEqual({
            id: phase.id,
            name: 'Applications',
            position: 1,
        });
    });

    it('returns the renamed phase', async () => {
        eventPhaseDomain.rename.mockResolvedValue({
            ...phase,
            name: 'Applied',
        });

        const result = await service.update(
            { id: phase.id },
            { name: 'Applied' },
        );

        expect(result.data?.name).toBe('Applied');
        expect(eventPhaseDomain.rename).toHaveBeenCalledWith(phase.id, {
            name: 'Applied',
        });
    });

    it('returns the reordered phase list', async () => {
        const phasedReorder = {
            ...phase,
            position: 2,
        };
        eventPhaseDomain.reorder.mockResolvedValue([phasedReorder]);

        const result = await service.reorder({ phases: [phase.id] });

        expect(result.data?.[0]?.position).toBe(2);
    });

    it('returns the deleted phase', async () => {
        eventPhaseDomain.deleteOneById.mockResolvedValue(phase);

        const result = await service.delete({ id: phase.id });

        expect(result.data?.id).toBe(phase.id);
        expect(eventPhaseDomain.deleteOneById).toHaveBeenCalledWith(phase.id);
    });
});
