import type { PaginationService } from '@common/pagination/services/pagination.service';
import type { TeamDomain } from '@modules/team/domains/team.domain';
import type { ITeam } from '@modules/team/interfaces/team.interface';
import { TeamHttpService } from '@modules/team/services/team.http.service';
import { TeamUtil } from '@modules/team/utils/team.util';

const eventId = 'd3f4b1c5-4e88-4a12-8a58-8e2e04e78a51';

function buildTeam(overrides: Partial<ITeam> = {}): ITeam {
    return {
        id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
        eventId,
        name: 'Logistics',
        description: 'Rooms, food, badges',
        archivedAt: null,
        approvedAt: null,
        createdAt: new Date('2026-10-01T00:00:00.000Z'),
        updatedAt: new Date('2026-10-01T00:00:00.000Z'),
        ...overrides,
    };
}

describe('TeamHttpService', () => {
    const teamDomain = {
        getListOffsetByStaff: vi.fn(),
        getOneById: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        archive: vi.fn(),
        approve: vi.fn(),
    };
    const paginationService = {
        offset: vi
            .fn()
            .mockReturnValue({ page: 1, pageSize: 20, limit: 20, offset: 0 }),
    };
    const service = new TeamHttpService(
        teamDomain as unknown as TeamDomain,
        new TeamUtil(),
        paginationService as unknown as PaginationService,
    );

    it('maps the domain page to response DTOs and keeps the page metadata', async () => {
        teamDomain.getListOffsetByStaff.mockResolvedValue({
            data: [buildTeam()],
            total: 1,
            page: 1,
            pageSize: 20,
        });

        const result = await service.getListOffsetByStaff({
            page: 1,
            pageSize: 20,
            eventId,
        });

        expect(result).toEqual({
            data: [
                {
                    id: buildTeam().id,
                    eventId,
                    name: 'Logistics',
                    description: 'Rooms, food, badges',
                    archivedAt: null,
                    approvedAt: null,
                },
            ],
            total: 1,
            page: 1,
            pageSize: 20,
        });
        expect(teamDomain.getListOffsetByStaff).toHaveBeenCalledWith(
            { page: 1, pageSize: 20, limit: 20, offset: 0 },
            { eventId },
        );
    });

    it('maps one team through the domain', async () => {
        const team = buildTeam();
        teamDomain.getOneById.mockResolvedValue(team);

        const result = await service.getOneById({ id: team.id });

        expect(result.data).toEqual({
            id: team.id,
            eventId,
            name: 'Logistics',
            description: 'Rooms, food, badges',
            archivedAt: null,
            approvedAt: null,
        });
    });

    it('creates and maps the created team', async () => {
        const team = buildTeam();
        teamDomain.create.mockResolvedValue(team);

        const result = await service.create({
            eventId,
            name: 'Logistics',
            description: 'Rooms, food, badges',
        });

        expect(result.data.id).toBe(team.id);
        expect(teamDomain.create).toHaveBeenCalledWith({
            eventId,
            name: 'Logistics',
            description: 'Rooms, food, badges',
        });
    });

    it('updates and maps the updated team', async () => {
        const team = buildTeam({ name: 'Sponsors' });
        teamDomain.update.mockResolvedValue(team);

        const result = await service.update(
            { id: team.id },
            { name: 'Sponsors' },
        );

        expect(result.data.name).toBe('Sponsors');
        expect(teamDomain.update).toHaveBeenCalledWith(team.id, {
            name: 'Sponsors',
        });
    });

    it('archives and maps the archived team', async () => {
        const team = buildTeam({
            archivedAt: new Date('2026-10-15T00:00:00.000Z'),
        });
        teamDomain.archive.mockResolvedValue(team);

        const result = await service.archive({ id: team.id });

        expect(result.data.archivedAt).toBe('2026-10-15T00:00:00.000Z');
        expect(teamDomain.archive).toHaveBeenCalledWith(team.id);
    });

    it('approves and maps the approved team', async () => {
        const team = buildTeam({
            approvedAt: new Date('2026-10-15T00:00:00.000Z'),
        });
        teamDomain.approve.mockResolvedValue(team);

        const result = await service.approve({ id: team.id });

        expect(result.data.approvedAt).toBe('2026-10-15T00:00:00.000Z');
        expect(teamDomain.approve).toHaveBeenCalledWith(team.id);
    });
});
