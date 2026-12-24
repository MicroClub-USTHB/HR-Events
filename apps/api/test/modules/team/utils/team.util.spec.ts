import type { ITeam } from '@modules/team/interfaces/team.interface';
import { TeamUtil } from '@modules/team/utils/team.util';

const eventId = 'd3f4b1c5-4e88-4a12-8a58-8e2e04e78a51';

function buildTeam(overrides: Partial<ITeam> = {}): ITeam {
    return {
        id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
        eventId,
        name: 'Logistics',
        description: 'Rooms, food, badges',
        archivedAt: null,
        approvedAt: new Date('2026-10-01T00:00:00.000Z'),
        createdAt: new Date('2026-10-01T00:00:00.000Z'),
        updatedAt: new Date('2026-10-01T00:00:00.000Z'),
        ...overrides,
    };
}

describe('TeamUtil', () => {
    const util = new TeamUtil();

    it('maps a row to its wire DTO', () => {
        expect(util.mapDto(buildTeam())).toEqual({
            id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            eventId,
            name: 'Logistics',
            description: 'Rooms, food, badges',
            archivedAt: null,
            approvedAt: '2026-10-01T00:00:00.000Z',
        });
    });

    it('maps a team waiting for approval to a null approvedAt', () => {
        expect(
            util.mapDto(buildTeam({ approvedAt: null })).approvedAt,
        ).toBeNull();
    });

    it('serialises an archived timestamp to ISO-8601', () => {
        const team = buildTeam({
            archivedAt: new Date('2026-10-15T08:30:00.000Z'),
        });

        expect(util.mapDto(team).archivedAt).toBe('2026-10-15T08:30:00.000Z');
    });
});
