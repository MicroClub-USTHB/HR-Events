import type {
    DiscordDto as ContractDiscordDto,
    LinkDiscordDto,
    ProvisionDiscordDto,
} from '@hr-event/contracts';
import type { DiscordDto } from '@modules/discord/dtos/discord.dto';
import type { DiscordLinkRequestDto } from '@modules/discord/dtos/request/discord.link.request.dto';
import type { DiscordProvisionRequestDto } from '@modules/discord/dtos/request/discord.provision.request.dto';

describe('DiscordDto', () => {
    it('is assignable to the wire type in @hr-event/contracts', () => {
        expectTypeOf<DiscordDto>().toExtend<ContractDiscordDto>();
    });

    it('accepts what the web sends to link an event', () => {
        expectTypeOf<LinkDiscordDto>().toExtend<DiscordLinkRequestDto>();
    });

    it('accepts what the web sends to provision an event', () => {
        expectTypeOf<ProvisionDiscordDto>().toExtend<DiscordProvisionRequestDto>();
    });
});
