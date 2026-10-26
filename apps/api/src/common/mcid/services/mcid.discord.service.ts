import { Injectable } from '@nestjs/common';
import type { McidDiscordCreatedEntityDto } from '@common/mcid/dtos/mcid.dto';
import { McidDiscordCreatedEntitySchema } from '@common/mcid/dtos/mcid.dto';
import { McidHttpService } from '@common/mcid/services/mcid.http.service';

@Injectable()
export class McidDiscordService {
    constructor(private readonly mcidHttpService: McidHttpService) {}

    /**
     * Creates a Discord category through MCID (M3).
     */
    async createCategory(
        serverId: string,
        dto: { name: string; idempotencyKey?: string },
    ): Promise<McidDiscordCreatedEntityDto> {
        const headers = dto.idempotencyKey
            ? { 'Idempotency-Key': dto.idempotencyKey }
            : undefined;

        return this.mcidHttpService.post(
            `/api/servers/${serverId}/categories`,
            dto,
            McidDiscordCreatedEntitySchema,
            headers,
        );
    }

    /**
     * Creates a Discord channel through MCID (M3).
     */
    async createChannel(
        serverId: string,
        dto: {
            name: string;
            parentId?: string;
            type?: number;
            idempotencyKey?: string;
        },
    ): Promise<McidDiscordCreatedEntityDto> {
        const headers = dto.idempotencyKey
            ? { 'Idempotency-Key': dto.idempotencyKey }
            : undefined;

        return this.mcidHttpService.post(
            `/api/servers/${serverId}/channels`,
            dto,
            McidDiscordCreatedEntitySchema,
            headers,
        );
    }

    /**
     * Creates a Discord role through MCID (M3).
     */
    async createRole(
        serverId: string,
        dto: {
            name: string;
            color?: number;
            permissions?: string;
            idempotencyKey?: string;
        },
    ): Promise<McidDiscordCreatedEntityDto> {
        const headers = dto.idempotencyKey
            ? { 'Idempotency-Key': dto.idempotencyKey }
            : undefined;

        return this.mcidHttpService.post(
            `/api/servers/${serverId}/roles`,
            dto,
            McidDiscordCreatedEntitySchema,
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
            scheduledStartTime: string;
            scheduledEndTime?: string;
            description?: string;
            entityType?: number;
            idempotencyKey?: string;
        },
    ): Promise<McidDiscordCreatedEntityDto> {
        const headers = dto.idempotencyKey
            ? { 'Idempotency-Key': dto.idempotencyKey }
            : undefined;

        return this.mcidHttpService.post(
            `/api/servers/${serverId}/scheduled-events`,
            dto,
            McidDiscordCreatedEntitySchema,
            headers,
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
