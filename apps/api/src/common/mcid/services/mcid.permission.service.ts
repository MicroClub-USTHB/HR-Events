import { Injectable } from '@nestjs/common';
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
        return this.mcidHttpService.post<McidPermissionBatchCheckDto>(
            '/api/permissions/check-batch',
            {
                discordId,
                serverId: targetServerId,
                permissions,
                mode,
            },
            McidPermissionBatchCheckSchema,
        );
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

        // MCID returns permission names uppercased (EVENTS.CHECKIN); HR compares lowercase (events.checkin).
        return result.permissions.map(permission => permission.toLowerCase());
    }
}
