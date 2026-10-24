import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumMcidStatusCodeError } from '@common/mcid/enums/mcid.status-code.enum';

/**
 * Raised when secret decryption fails due to tampered ciphertext or bad key.
 * @public
 */
export class SecretTamperedException extends AppBaseException {
    readonly module = 'mcid';
    readonly statusCode = EnumMcidStatusCodeError.secretTampered;
    readonly statusCodeKey = EnumMcidStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.INTERNAL_SERVER_ERROR;

    constructor(message = 'Failed to decrypt secret payload') {
        super(message);
    }
}
