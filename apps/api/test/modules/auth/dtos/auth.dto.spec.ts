import type { IAuthMeResponse } from '@hr-event/contracts';
import type { AuthMeDto } from '@modules/auth/dtos/auth.dto';

describe('AuthMeDto', () => {
    it('is assignable to the wire type in @hr-event/contracts', () => {
        expectTypeOf<AuthMeDto>().toExtend<IAuthMeResponse>();
    });
});
