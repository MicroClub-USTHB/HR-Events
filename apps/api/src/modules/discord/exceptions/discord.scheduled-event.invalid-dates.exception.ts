import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumDiscordStatusCodeError } from '@modules/discord/enums/discord.status-code.enum';

/**
 * Raised when Discord cannot schedule the event: it has already started, or it
 * does not end strictly after it starts.
 * @public
 */
export class DiscordScheduledEventInvalidDatesException extends AppBaseException {
    readonly module = 'discord';
    readonly statusCode = EnumDiscordStatusCodeError.scheduledEventInvalidDates;
    readonly statusCodeKey = EnumDiscordStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.BAD_REQUEST;

    constructor() {
        super(
            'A Discord scheduled event must start in the future and end after it starts',
        );
    }
}
