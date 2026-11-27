import type { McidMemberService } from '@common/mcid/services/mcid.member.service';
import type { TeamCommentDomain } from '@modules/team/domains/team.comment.domain';
import type { ITeamComment } from '@modules/team/interfaces/team.comment.interface';
import { TeamCommentHttpService } from '@modules/team/services/team.comment.http.service';

const teamId = '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11';
const discordId = '123456789012345678';

function buildComment(overrides: Partial<ITeamComment> = {}): ITeamComment {
    return {
        id: '5c5c5c5c-8f0f-4a53-9a43-2a5f3f2d9e11',
        teamId,
        authorDiscordId: discordId,
        authorName: 'Sara B.',
        body: 'Note',
        createdAt: new Date('2026-11-01T10:00:00.000Z'),
        ...overrides,
    };
}

describe('TeamCommentHttpService', () => {
    const teamCommentDomain = {
        getListByTeamId: vi.fn(),
        create: vi.fn(),
        delete: vi.fn(),
    };
    const mcidMemberService = { getMember: vi.fn() };
    const service = new TeamCommentHttpService(
        teamCommentDomain as unknown as TeamCommentDomain,
        mcidMemberService as unknown as McidMemberService,
    );

    beforeEach(() => {
        vi.resetAllMocks();
    });

    it('lists the comments as DTOs with ISO dates', async () => {
        teamCommentDomain.getListByTeamId.mockResolvedValue([buildComment()]);

        await expect(service.getListByTeamId({ id: teamId })).resolves.toEqual({
            data: [
                {
                    id: '5c5c5c5c-8f0f-4a53-9a43-2a5f3f2d9e11',
                    teamId,
                    authorDiscordId: discordId,
                    authorName: 'Sara B.',
                    body: 'Note',
                    createdAt: '2026-11-01T10:00:00.000Z',
                },
            ],
        });
    });

    it('signs a new comment with the name the author goes by in the club', async () => {
        mcidMemberService.getMember.mockResolvedValue({
            displayName: 'Sara B.',
            globalName: 'sara',
            username: 'sara_b',
        });
        teamCommentDomain.create.mockResolvedValue(buildComment());

        await service.create({ id: teamId }, { body: 'Note' }, discordId);

        expect(teamCommentDomain.create).toHaveBeenCalledWith(
            teamId,
            { discordId, name: 'Sara B.' },
            'Note',
        );
    });

    it('falls back to the global name, then the username', async () => {
        teamCommentDomain.create.mockResolvedValue(buildComment());

        mcidMemberService.getMember.mockResolvedValueOnce({
            displayName: null,
            globalName: 'sara',
            username: 'sara_b',
        });
        await service.create({ id: teamId }, { body: 'x' }, discordId);
        mcidMemberService.getMember.mockResolvedValueOnce({
            displayName: null,
            globalName: null,
            username: 'sara_b',
        });
        await service.create({ id: teamId }, { body: 'x' }, discordId);

        expect(teamCommentDomain.create.mock.calls[0][1].name).toBe('sara');
        expect(teamCommentDomain.create.mock.calls[1][1].name).toBe('sara_b');
    });

    it('still takes the comment when MCID cannot say who the author is', async () => {
        mcidMemberService.getMember.mockRejectedValue(new Error('down'));
        teamCommentDomain.create.mockResolvedValue(buildComment());

        await service.create({ id: teamId }, { body: 'Note' }, discordId);

        expect(teamCommentDomain.create).toHaveBeenCalledWith(
            teamId,
            { discordId, name: discordId },
            'Note',
        );
    });

    it('returns the deleted comment', async () => {
        teamCommentDomain.delete.mockResolvedValue(buildComment());

        const result = await service.delete({ id: 'c1' });

        expect(result.data.body).toBe('Note');
    });
});
