import type { TeamDomain } from '@modules/team/domains/team.domain';
import { TeamCommentDomain } from '@modules/team/domains/team.comment.domain';
import { TeamNotFoundException } from '@modules/team/exceptions/team.not-found.exception';
import { TeamCommentNotFoundException } from '@modules/team/exceptions/team.comment-not-found.exception';
import type { ITeamComment } from '@modules/team/interfaces/team.comment.interface';
import type { TeamCommentRepository } from '@modules/team/repositories/team.comment.repository';

const teamId = '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11';

function buildComment(overrides: Partial<ITeamComment> = {}): ITeamComment {
    return {
        id: '5c5c5c5c-8f0f-4a53-9a43-2a5f3f2d9e11',
        teamId,
        authorDiscordId: '123456789012345678',
        authorName: 'Sara B.',
        body: 'Two of them are first-years.',
        createdAt: new Date('2026-11-01T10:00:00.000Z'),
        ...overrides,
    };
}

describe('TeamCommentDomain', () => {
    const teamCommentRepository = {
        findAllByTeamId: vi.fn(),
        findOneById: vi.fn(),
        create: vi.fn(),
        deleteById: vi.fn(),
    };
    const teamDomain = { getOneById: vi.fn() };
    const domain = new TeamCommentDomain(
        teamCommentRepository as unknown as TeamCommentRepository,
        teamDomain as unknown as TeamDomain,
    );

    beforeEach(() => {
        vi.resetAllMocks();
        teamDomain.getOneById.mockResolvedValue({ id: teamId });
    });

    describe('getListByTeamId', () => {
        it('lists the comments of an existing team', async () => {
            const comments = [buildComment()];
            teamCommentRepository.findAllByTeamId.mockResolvedValue(comments);

            await expect(domain.getListByTeamId(teamId)).resolves.toBe(
                comments,
            );
            expect(teamCommentRepository.findAllByTeamId).toHaveBeenCalledWith(
                teamId,
            );
        });

        it('refuses a team that does not exist', async () => {
            teamDomain.getOneById.mockRejectedValue(
                new TeamNotFoundException(),
            );

            await expect(domain.getListByTeamId(teamId)).rejects.toBeInstanceOf(
                TeamNotFoundException,
            );
            expect(
                teamCommentRepository.findAllByTeamId,
            ).not.toHaveBeenCalled();
        });
    });

    describe('create', () => {
        it('stores the comment with its author and a trimmed body', async () => {
            const created = buildComment();
            teamCommentRepository.create.mockResolvedValue(created);

            await expect(
                domain.create(
                    teamId,
                    { discordId: '123456789012345678', name: 'Sara B.' },
                    '  Two of them are first-years.  ',
                ),
            ).resolves.toBe(created);
            expect(teamCommentRepository.create).toHaveBeenCalledWith({
                teamId,
                authorDiscordId: '123456789012345678',
                authorName: 'Sara B.',
                body: 'Two of them are first-years.',
            });
        });

        it('refuses a team that does not exist', async () => {
            teamDomain.getOneById.mockRejectedValue(
                new TeamNotFoundException(),
            );

            await expect(
                domain.create(teamId, { discordId: '1', name: 'x' }, 'hi'),
            ).rejects.toBeInstanceOf(TeamNotFoundException);
            expect(teamCommentRepository.create).not.toHaveBeenCalled();
        });
    });

    describe('delete', () => {
        it('deletes a comment and returns it', async () => {
            const comment = buildComment();
            teamCommentRepository.findOneById.mockResolvedValue(comment);
            teamCommentRepository.deleteById.mockResolvedValue(true);

            await expect(domain.delete(comment.id)).resolves.toBe(comment);
            expect(teamCommentRepository.deleteById).toHaveBeenCalledWith(
                comment.id,
            );
        });

        it('throws TeamCommentNotFoundException for an unknown comment', async () => {
            teamCommentRepository.findOneById.mockResolvedValue(null);

            await expect(domain.delete('missing')).rejects.toBeInstanceOf(
                TeamCommentNotFoundException,
            );
            expect(teamCommentRepository.deleteById).not.toHaveBeenCalled();
        });
    });
});
