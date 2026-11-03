import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumDiscordStatusCodeError } from '@modules/discord/enums/discord.status-code.enum';

/**
 * Raised when MCID has no endpoint for a Discord write yet.
 * @public
 */
export class DiscordMcidUnavailableException extends AppBaseException {
    readonly module = 'discord';
    readonly statusCode = EnumDiscordStatusCodeError.mcidEndpointUnavailable;
    readonly statusCodeKey = EnumDiscordStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.SERVICE_UNAVAILABLE;

    constructor() {
        super('MCID does not offer this Discord action yet');
    }
}
