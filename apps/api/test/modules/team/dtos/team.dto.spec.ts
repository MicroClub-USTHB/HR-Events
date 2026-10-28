import type { TeamDto as ContractTeamDto } from '@hr-event/contracts';
import type { TeamDto } from '@modules/team/dtos/team.dto';

describe('TeamDto', () => {
    it('is assignable to the wire type in @hr-event/contracts', () => {
        expectTypeOf<TeamDto>().toExtend<ContractTeamDto>();
    });
});
