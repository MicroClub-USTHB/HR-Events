import { Injectable } from '@nestjs/common';
import type {
    McidDiscordCreatedEntityDto,
    McidDiscordInviteDto,
} from '@common/mcid/dtos/mcid.dto';
import {
    McidDiscordCreatedEntitySchema,
    McidDiscordInviteSchema,
} from '@common/mcid/dtos/mcid.dto';
import { McidHttpService } from '@common/mcid/services/mcid.http.service';

@Injectable()
export class McidDiscordService {
    constructor(private readonly mcidHttpService: McidHttpService) {}

    private async createEntity(
        path: string,
        { idempotencyKey, ...body }: { idempotencyKey?: string },
    ): Promise<McidDiscordCreatedEntityDto> {
        const headers = idempotencyKey
            ? { 'Idempotency-Key': idempotencyKey }
            : undefined;

        return this.mcidHttpService.post(
            path,
            body,
            McidDiscordCreatedEntitySchema,
            headers,
        );
    }

    /**
     * Creates a Discord category through MCID (M3).
     */
    async createCategory(
        serverId: string,
        dto: { name: string; idempotencyKey?: string },
    ): Promise<McidDiscordCreatedEntityDto> {
        return this.createEntity(`/api/servers/${serverId}/categories`, dto);
    }

    /**
     * Creates a Discord channel through MCID (M3).
     */
    async createChannel(
        serverId: string,
        dto: {
            name: string;
            type?: 'text' | 'voice';
            parentId?: string;
            idempotencyKey?: string;
        },
    ): Promise<McidDiscordCreatedEntityDto> {
        return this.createEntity(`/api/servers/${serverId}/channels`, dto);
    }

    /**
     * Creates a Discord role with no permissions through MCID (M3).
     */
    async createRole(
        serverId: string,
        dto: {
            name: string;
            color?: number;
            mentionable?: boolean;
            idempotencyKey?: string;
        },
    ): Promise<McidDiscordCreatedEntityDto> {
        return this.createEntity(`/api/servers/${serverId}/roles`, dto);
    }

    /**
     * Creates an invite link for a channel through MCID (M3).
     */
    async createInvite(
        serverId: string,
        channelId: string,
        {
            idempotencyKey,
            ...body
        }: {
            maxAgeSeconds?: number;
            maxUses?: number;
            idempotencyKey?: string;
        },
    ): Promise<McidDiscordInviteDto> {
        const headers = idempotencyKey
            ? { 'Idempotency-Key': idempotencyKey }
            : undefined;

        return this.mcidHttpService.post(
            `/api/servers/${serverId}/channels/${channelId}/invites`,
            body,
            McidDiscordInviteSchema,
            headers,
        );
    }

    /**
     * Creates a Discord scheduled event through MCID (M3).
     */
    async createScheduledEvent(
        serverId: string,
        dto: {
            name: string;
            startsAt: string;
            endsAt?: string;
            description?: string;
            location?: string;
            idempotencyKey?: string;
        },
    ): Promise<McidDiscordCreatedEntityDto> {
        return this.createEntity(
            `/api/servers/${serverId}/scheduled-events`,
            dto,
        );
    }

    /**
     * Assigns a role to a member in a server through MCID (M3).
     */
    async assignRole(
        serverId: string,
        discordId: string,
        roleId: string,
    ): Promise<void> {
        await this.mcidHttpService.put(
            `/api/servers/${serverId}/members/${discordId}/roles/${roleId}`,
            {},
        );
    }

    /**
     * Removes a role from a member in a server through MCID (M3).
     */
    async removeRole(
        serverId: string,
        discordId: string,
        roleId: string,
    ): Promise<void> {
        await this.mcidHttpService.delete(
            `/api/servers/${serverId}/members/${discordId}/roles/${roleId}`,
        );
    }
}
