import type { IEventPhase } from '@modules/event/interfaces/event.phase.interface';
import { EventPhaseUtil } from '@modules/event/utils/event.phase.util';

describe('EventPhaseUtil', () => {
    it('maps the phase row to its DTO', () => {
        const phase: IEventPhase = {
            id: '93af3f5f-4a01-4f6a-81a5-5df3d31f2347',
            name: 'Applications',
            position: 1,
            createdAt: new Date('2026-10-01T00:00:00Z'),
            updatedAt: new Date('2026-10-01T00:00:00Z'),
        };

        const dto = new EventPhaseUtil().mapDto(phase);

        expect(dto).toStrictEqual({
            id: phase.id,
            name: 'Applications',
            position: 1,
        });
    });
});
