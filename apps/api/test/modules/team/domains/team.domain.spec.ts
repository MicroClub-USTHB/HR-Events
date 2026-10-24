import { TeamDomain } from '@modules/team/domains/team.domain';
import { TeamNotFoundException } from '@modules/team/exceptions/team.not-found.exception';
import type { ITeam } from '@modules/team/interfaces/team.interface';
import type { TeamRepository } from '@modules/team/repositories/team.repository';

const team: ITeam = {
    id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
    name: 'Example',
    createdAt: new Date('2026-10-01T00:00:00Z'),
    updatedAt: new Date('2026-10-01T00:00:00Z'),
};

describe('TeamDomain', () => {
    const teamRepository = {
        findWithPaginationOffsetByStaff: vi.fn(),
        findOneById: vi.fn(),
        create: vi.fn(),
    };
    const domain = new TeamDomain(teamRepository as unknown as TeamRepository);

    beforeEach(() => {
        vi.resetAllMocks();
    });

    it('returns the team when it exists', async () => {
        teamRepository.findOneById.mockResolvedValue(team);

        await expect(domain.getOneById(team.id)).resolves.toBe(team);
    });

    it('throws TeamNotFoundException when the team is missing', async () => {
        teamRepository.findOneById.mockResolvedValue(null);

        await expect(domain.getOneById(team.id)).rejects.toBeInstanceOf(
            TeamNotFoundException,
        );
    });

    it('creates through the repository', async () => {
        teamRepository.create.mockResolvedValue(team);

        await expect(domain.create({ name: 'Example' })).resolves.toBe(team);
    });
});
