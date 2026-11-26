import { StaffUtil } from '@modules/staff/utils/staff.util';
import type { IStaff } from '@modules/staff/interfaces/staff.interface';

describe('StaffUtil', () => {
    const util = new StaffUtil();
    const staff: IStaff = {
        id: '9a1e5c20-1f3b-4c7a-9d61-0b7f6d2e8a11',
        eventId: 'd3f4b1c5-4e88-4a12-8a58-8e2e04e78a51',
        discordId: '412345678901234567',
        department: 'Logistics',
        archivedAt: null,
        createdAt: new Date('2026-10-01T00:00:00.000Z'),
        updatedAt: new Date('2026-10-01T00:00:00.000Z'),
    };

    it('maps a record to its wire shape without profile data', () => {
        expect(util.mapDto(staff)).toEqual({
            id: staff.id,
            eventId: staff.eventId,
            discordId: staff.discordId,
            department: 'Logistics',
            archivedAt: null,
        });
    });

    it('serialises the archive date as ISO-8601', () => {
        const archivedAt = new Date('2026-10-20T10:00:00.000Z');

        expect(util.mapDto({ ...staff, archivedAt }).archivedAt).toBe(
            '2026-10-20T10:00:00.000Z',
        );
    });
});
