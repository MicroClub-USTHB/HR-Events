import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumPersonStatusCodeError } from '@modules/person/enums/person.status-code.enum';

/**
 * Raised when a person type name is already used.
 * @public
 */
export class PersonTypeNameTakenException extends AppBaseException {
    readonly module = 'person';
    readonly statusCode = EnumPersonStatusCodeError.nameTaken;
    readonly statusCodeKey = EnumPersonStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('A person type with this name already exists');
    }
}
