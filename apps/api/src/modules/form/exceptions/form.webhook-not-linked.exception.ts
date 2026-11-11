import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumFormStatusCodeError } from '@modules/form/enums/form.status-code.enum';

/**
 * Raised when attempting to open a form without a linked MCID webhook.
 * @public
 */
export class FormWebhookNotLinkedException extends AppBaseException {
    readonly module = 'form';
    readonly statusCode = EnumFormStatusCodeError.webhookNotLinked;
    readonly statusCodeKey = EnumFormStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('Form does not have a linked MCID webhook');
    }
}
