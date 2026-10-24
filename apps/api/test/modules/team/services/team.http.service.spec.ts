import type { PaginationService } from '@common/pagination/services/pagination.service';
import type { TeamDomain } from '@modules/team/domains/team.domain';
import type { ITeam } from '@modules/team/interfaces/team.interface';
import { TeamHttpService } from '@modules/team/services/team.http.service';
import { TeamUtil } from '@modules/team/utils/team.util';

describe('TeamHttpService', () => {
    const teamDomain = { getListOffsetByStaff: vi.fn() };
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
        const team = {
            id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            name: 'Example',
        } as ITeam;
        teamDomain.getListOffsetByStaff.mockResolvedValue({
            data: [team],
            total: 1,
            page: 1,
            pageSize: 20,
        });

        const result = await service.getListOffsetByStaff({
            page: 1,
            pageSize: 20,
        });

        expect(result).toEqual({
            data: [{ id: team.id, name: 'Example' }],
            total: 1,
            page: 1,
            pageSize: 20,
        });
    });
});
