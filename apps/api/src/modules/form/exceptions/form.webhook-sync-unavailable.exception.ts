import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumFormStatusCodeError } from '@modules/form/enums/form.status-code.enum';

/**
 * Raised when MCID cannot create project webhooks yet (MCID change M2); link one manually instead.
 * @public
 */
export class FormWebhookSyncUnavailableException extends AppBaseException {
    readonly module = 'form';
    readonly statusCode = EnumFormStatusCodeError.webhookSyncUnavailable;
    readonly statusCodeKey = EnumFormStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor(
        message = 'MCID cannot create webhooks for this project yet: link a webhook manually',
    ) {
        super(message);
    }
}
