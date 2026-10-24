import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumTeamStatusCodeError } from '@modules/team/enums/team.status-code.enum';

/**
 * Raised when the requested team does not exist.
 * @public
 */
export class TeamNotFoundException extends AppBaseException {
    readonly module = 'team';
    readonly statusCode = EnumTeamStatusCodeError.notFound;
    readonly statusCodeKey = EnumTeamStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.NOT_FOUND;

    constructor() {
        super('Team not found');
    }
}
