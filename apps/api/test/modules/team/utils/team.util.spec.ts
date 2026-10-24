import type { ITeam } from '@modules/team/interfaces/team.interface';
import { TeamUtil } from '@modules/team/utils/team.util';

describe('TeamUtil', () => {
    it('maps a row to its wire DTO', () => {
        const team = {
            id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            name: 'Example',
        } as ITeam;

        expect(new TeamUtil().mapDto(team)).toEqual({
            id: team.id,
            name: 'Example',
        });
    });
});
