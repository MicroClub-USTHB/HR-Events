import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumTeamStatusCodeError } from '@modules/team/enums/team.status-code.enum';

/**
 * Raised when an archived team is edited or archived again.
 * @public
 */
export class TeamArchivedException extends AppBaseException {
    readonly module = 'team';
    readonly statusCode = EnumTeamStatusCodeError.archived;
    readonly statusCodeKey = EnumTeamStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('An archived team cannot be modified');
    }
}
