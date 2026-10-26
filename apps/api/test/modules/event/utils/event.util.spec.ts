import type { IEvent } from '@modules/event/interfaces/event.interface';
import type { IEventPhase } from '@modules/event/interfaces/event.phase.interface';
import { EventUtil } from '@modules/event/utils/event.util';

const event: IEvent = {
    id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
    name: 'CTF',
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

const phase: IEventPhase = {
    id: '93af3f5f-4a01-4f6a-81a5-5df3d31f2347',
    name: 'Applications',
    position: 1,
    createdAt: new Date('2026-10-01T00:00:00Z'),
    updatedAt: new Date('2026-10-01T00:00:00Z'),
};

describe('EventUtil', () => {
    it('serializes dates to ISO strings and keeps null links null', () => {
        const dto = new EventUtil().mapDto(event);

        expect(dto.startsAt).toBe('2026-11-01T09:00:00.000Z');
        expect(dto.endsAt).toBe('2026-11-01T18:00:00.000Z');
        expect(dto.phaseId).toBeNull();
        expect(dto.createdBy).toBeNull();
        expect(dto.archivedAt).toBeNull();
    });

    it('keeps the linked phase, creator and archived date when set', () => {
        const archived: IEvent = {
            ...event,
            phaseId: phase.id,
            createdBy: 'user-1',
            archivedAt: new Date('2026-10-02T00:00:00Z'),
        };

        const dto = new EventUtil().mapDto(archived);

        expect(dto.phaseId).toBe(phase.id);
        expect(dto.createdBy).toBe('user-1');
        expect(dto.archivedAt).toBe('2026-10-02T00:00:00.000Z');
    });
});
