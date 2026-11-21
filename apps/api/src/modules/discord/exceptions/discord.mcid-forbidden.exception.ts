import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumDiscordStatusCodeError } from '@modules/discord/enums/discord.status-code.enum';

/**
 * Raised when MCID refuses a Discord write: the server is not one the platform's
 * MCID project may manage, or the project lacks the scope for it.
 * @public
 */
export class DiscordMcidForbiddenException extends AppBaseException {
    readonly module = 'discord';
    readonly statusCode = EnumDiscordStatusCodeError.mcidForbidden;
    readonly statusCodeKey = EnumDiscordStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.BAD_GATEWAY;

    constructor() {
        super('MCID does not let the platform manage this Discord server');
    }
}
