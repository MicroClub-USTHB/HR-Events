import { Injectable } from '@nestjs/common';
import type { McidMemberDto } from '@common/mcid/dtos/mcid.dto';
import { McidMemberSchema } from '@common/mcid/dtos/mcid.dto';
import { McidHttpService } from '@common/mcid/services/mcid.http.service';

@Injectable()
export class McidMemberService {
    constructor(private readonly mcidHttpService: McidHttpService) {}

    /**
     * Looks up member profile and club membership status in a server.
     */
    async getMember(
        discordId: string,
        serverId?: string,
    ): Promise<McidMemberDto> {
        const targetServerId =
            serverId ?? this.mcidHttpService.getConfig().serverId;
        return this.mcidHttpService.get<McidMemberDto>(
            `/api/servers/${targetServerId}/members/${discordId}`,
            McidMemberSchema,
        );
    }
}
