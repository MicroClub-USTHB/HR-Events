import type {
    CreateDiscordLayoutDto,
    DiscordLayoutDto as ContractDiscordLayoutDto,
} from '@hr-event/contracts';
import type { DiscordLayoutDto } from '@modules/discord/dtos/discord.layout.dto';
import type { DiscordLayoutCreateRequestDto } from '@modules/discord/dtos/request/discord.layout.create.request.dto';

describe('DiscordLayoutDto', () => {
    it('is assignable to the wire type in @hr-event/contracts', () => {
        expectTypeOf<DiscordLayoutDto>().toExtend<ContractDiscordLayoutDto>();
    });

    it('accepts what the web sends to create or replace a layout', () => {
        expectTypeOf<CreateDiscordLayoutDto>().toExtend<DiscordLayoutCreateRequestDto>();
    });
});
