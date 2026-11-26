import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumPersonStatusCodeError } from '@modules/person/enums/person.status-code.enum';

/**
 * Raised when the email that is being set already belongs to another person.
 * @public
 */
export class PersonEmailTakenException extends AppBaseException {
    readonly module = 'person';
    readonly statusCode = EnumPersonStatusCodeError.emailTaken;
    readonly statusCodeKey = EnumPersonStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('Another person already uses this email');
    }
}
