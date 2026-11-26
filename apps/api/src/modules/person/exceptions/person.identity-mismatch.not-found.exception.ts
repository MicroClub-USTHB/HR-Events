import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumPersonStatusCodeError } from '@modules/person/enums/person.status-code.enum';

/**
 * Raised when an identity mismatch does not exist.
 * @public
 */
export class PersonIdentityMismatchNotFoundException extends AppBaseException {
    readonly module = 'person';
    readonly statusCode = EnumPersonStatusCodeError.mismatchNotFound;
    readonly statusCodeKey = EnumPersonStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.NOT_FOUND;

    constructor() {
        super('Identity mismatch not found');
    }
}
