import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumDiscordStatusCodeError } from '@modules/discord/enums/discord.status-code.enum';

/**
 * Raised when a layout template name is already used.
 * @public
 */
export class DiscordLayoutNameTakenException extends AppBaseException {
    readonly module = 'discord';
    readonly statusCode = EnumDiscordStatusCodeError.layoutNameTaken;
    readonly statusCodeKey = EnumDiscordStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('A Discord layout template with this name already exists');
    }
}
