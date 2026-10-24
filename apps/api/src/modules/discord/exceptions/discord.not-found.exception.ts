import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumDiscordStatusCodeError } from '@modules/discord/enums/discord.status-code.enum';

/**
 * Raised when the requested discord does not exist.
 * @public
 */
export class DiscordNotFoundException extends AppBaseException {
    readonly module = 'discord';
    readonly statusCode = EnumDiscordStatusCodeError.notFound;
    readonly statusCodeKey = EnumDiscordStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.NOT_FOUND;

    constructor() {
        super('Discord not found');
    }
}
