import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumTeamStatusCodeError } from '@modules/team/enums/team.status-code.enum';

/**
 * Raised when the team name is already used in the same event.
 * @public
 */
export class TeamNameTakenException extends AppBaseException {
    readonly module = 'team';
    readonly statusCode = EnumTeamStatusCodeError.nameTaken;
    readonly statusCodeKey = EnumTeamStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('A team with this name already exists in this event');
    }
}
