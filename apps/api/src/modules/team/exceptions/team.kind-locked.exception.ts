import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumTeamStatusCodeError } from '@modules/team/enums/team.status-code.enum';

/**
 * Raised when the kind of a team would change.
 * @public
 */
export class TeamKindLockedException extends AppBaseException {
    readonly module = 'team';
    readonly statusCode = EnumTeamStatusCodeError.kindLocked;
    readonly statusCodeKey = EnumTeamStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('The team kind cannot change');
    }
}
