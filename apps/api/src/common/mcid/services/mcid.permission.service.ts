import { Injectable } from '@nestjs/common';
import { EVENT_PERMISSIONS } from '@hr-event/contracts';
import type {
    McidPermissionBatchCheckDto,
    McidPermissionCheckDto,
} from '@common/mcid/dtos/mcid.dto';
import {
    McidMemberPermissionsSchema,
    McidPermissionBatchCheckSchema,
    McidPermissionCheckSchema,
} from '@common/mcid/dtos/mcid.dto';
import { McidHttpService } from '@common/mcid/services/mcid.http.service';

@Injectable()
export class McidPermissionService {
    constructor(private readonly mcidHttpService: McidHttpService) {}

    /**
     * Checks if a member holds a single permission in the server.
     */
    async checkPermission(
        discordId: string,
        permission: string,
        serverId?: string,
    ): Promise<boolean> {
        const targetServerId =
            serverId ?? this.mcidHttpService.getConfig().serverId;
        const result = await this.mcidHttpService.post<McidPermissionCheckDto>(
            '/api/permissions/check',
            {
                discordId,
                serverId: targetServerId,
                permission,
            },
            McidPermissionCheckSchema,
        );

        return result.allowed;
    }

    /**
     * Evaluates multiple permissions in batch (ALL or ANY mode).
     */
    async checkPermissionBatch(
        discordId: string,
        permissions: string[],
        mode: 'ALL' | 'ANY' = 'ANY',
        serverId?: string,
    ): Promise<McidPermissionBatchCheckDto> {
        const targetServerId =
            serverId ?? this.mcidHttpService.getConfig().serverId;
        const result =
            await this.mcidHttpService.post<McidPermissionBatchCheckDto>(
                '/api/permissions/check-batch',
                {
                    discordId,
                    serverId: targetServerId,
                    permissions,
                    mode,
                },
                McidPermissionBatchCheckSchema,
            );

        return {
            allowed: result.allowed,
            matched: result.matched?.map(toHrPermissionName),
            missing: result.missing?.map(toHrPermissionName),
        };
    }

    /**
     * Fetches all effective permissions for a member in a server.
     */
    async getMemberPermissions(
        discordId: string,
        serverId?: string,
    ): Promise<string[]> {
        const targetServerId =
            serverId ?? this.mcidHttpService.getConfig().serverId;
        const result = await this.mcidHttpService.get(
            `/api/permissions/${targetServerId}/${discordId}`,
            McidMemberPermissionsSchema,
        );

        const permissions = result.permissions.map(toHrPermissionName);

        // MCID's own checks treat ADMINISTRATOR as every permission; the list
        // endpoint does not expand it, so grant the event permissions here.
        if (!permissions.includes('administrator')) {
            return permissions;
        }

        return [...new Set([...permissions, ...EVENT_PERMISSIONS])];
    }
}

// MCID returns permission names uppercased (EVENTS.CHECKIN); HR compares lowercase (events.checkin).
function toHrPermissionName(permission: string): string {
    return permission.toLowerCase();
}
