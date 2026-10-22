import type { IEvent } from '@modules/event/interfaces/event.interface';
import { EventUtil } from '@modules/event/utils/event.util';

describe('EventUtil', () => {
    it('serializes dates to ISO strings and keeps null links null', () => {
        const event = {
            id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            name: 'CTF',
            startsAt: new Date('2026-11-01T09:00:00Z'),
            endsAt: new Date('2026-11-01T18:00:00Z'),
            location: 'USTHB',
            description: '',
            isTeamBased: false,
            discordInviteUrl: null,
            registrationStatus: 'open',
            archivedAt: null,
            createdAt: new Date(),
            updatedAt: new Date(),
        } as IEvent;

        const dto = new EventUtil().mapDto(event);

        expect(dto.startsAt).toBe('2026-11-01T09:00:00.000Z');
        expect(dto.archivedAt).toBeNull();
        expect(dto.discordInviteUrl).toBeNull();
    });
});
