import { Injectable } from '@nestjs/common';
import type {
    McidCreatedWebhookDto,
    McidProjectWebhookDto,
    McidProjectWebhookListDto,
    McidRotatedSecretDto,
    McidSubmissionDto,
    McidSubmissionListDto,
} from '@common/mcid/dtos/mcid.dto';
import {
    McidCreatedWebhookSchema,
    McidProjectWebhookListSchema,
    McidProjectWebhookSchema,
    McidRotatedSecretSchema,
    McidSubmissionListSchema,
    McidSubmissionSchema,
} from '@common/mcid/dtos/mcid.dto';
import { McidHttpService } from '@common/mcid/services/mcid.http.service';
import {
    SIGNATURE_HEADER,
    signPayload,
} from '@common/mcid/utils/mcid.signature.util';

@Injectable()
export class McidWebhookService {
    constructor(private readonly mcidHttpService: McidHttpService) {}

    /**
     * Submits payload to an MCID inbound webhook, signing freshly at send time.
     */
    async submitInboundWebhook(
        webhookId: string,
        secret: string,
        payload: Record<string, unknown>,
    ): Promise<void> {
        const rawBody = JSON.stringify(payload);
        const signature = signPayload(secret, rawBody);

        await this.mcidHttpService.post(
            `/api/inbound-webhooks/${webhookId}/submit`,
            rawBody,
            undefined,
            {
                [SIGNATURE_HEADER]: signature,
            },
        );
    }

    /**
     * Lists the project's own inbound webhooks.
     */
    async listProjectWebhooks(query?: {
        limit?: number;
        offset?: number;
    }): Promise<McidProjectWebhookListDto> {
        const params = new URLSearchParams();
        if (query?.limit !== undefined) {
            params.set('limit', String(query.limit));
        }
        if (query?.offset !== undefined) {
            params.set('offset', String(query.offset));
        }
        const qs = params.toString();
        const path = `/api/project/inbound-webhooks${qs ? `?${qs}` : ''}`;

        return this.mcidHttpService.get(path, McidProjectWebhookListSchema);
    }

    /**
     * Pulls submissions for a project inbound webhook.
     */
    async listSubmissions(
        webhookId: string,
        query?: {
            cursor?: string;
            limit?: number;
            dateFrom?: string;
            dateTo?: string;
            serverId?: string;
        },
    ): Promise<McidSubmissionListDto> {
        const targetServerId =
            query?.serverId ?? this.mcidHttpService.getConfig().serverId;
        const params = new URLSearchParams();
        if (targetServerId) {
            params.set('serverId', targetServerId);
        }
        if (query?.cursor) {
            params.set('cursor', query.cursor);
        }
        if (query?.limit) {
            params.set('limit', String(query.limit));
        }
        if (query?.dateFrom) {
            params.set('dateFrom', query.dateFrom);
        }
        if (query?.dateTo) {
            params.set('dateTo', query.dateTo);
        }

        const qs = params.toString();
        const path = `/api/project/inbound-webhooks/${webhookId}/submissions${qs ? `?${qs}` : ''}`;

        return this.mcidHttpService.get(path, McidSubmissionListSchema);
    }

    /**
     * Retrieves a single submission for a project inbound webhook.
     */
    async getSubmission(
        webhookId: string,
        submissionId: string,
        serverId?: string,
    ): Promise<McidSubmissionDto> {
        const targetServerId =
            serverId ?? this.mcidHttpService.getConfig().serverId;
        const params = new URLSearchParams();
        if (targetServerId) {
            params.set('serverId', targetServerId);
        }
        const qs = params.toString();
        const path = `/api/project/inbound-webhooks/${webhookId}/submissions/${submissionId}${qs ? `?${qs}` : ''}`;

        return this.mcidHttpService.get(path, McidSubmissionSchema);
    }

    /**
     * Creates a new project inbound webhook.
     */
    async createProjectWebhook(
        dto: {
            name: string;
            slug: string;
            schema: Record<string, unknown>;
            allowedRoleIds?: string[];
        },
        serverId?: string,
    ): Promise<McidCreatedWebhookDto> {
        const targetServerId =
            serverId ?? this.mcidHttpService.getConfig().serverId;
        const params = new URLSearchParams();
        if (targetServerId) {
            params.set('serverId', targetServerId);
        }
        const qs = params.toString();
        const path = `/api/project/inbound-webhooks${qs ? `?${qs}` : ''}`;

        return this.mcidHttpService.post(path, dto, McidCreatedWebhookSchema);
    }

    /**
     * Updates the name and schema of a project inbound webhook; its slug and secret stay.
     */
    async updateProjectWebhook(
        webhookId: string,
        dto: { name?: string; schema?: Record<string, unknown> },
        serverId?: string,
    ): Promise<McidProjectWebhookDto> {
        const targetServerId =
            serverId ?? this.mcidHttpService.getConfig().serverId;
        const params = new URLSearchParams({ serverId: targetServerId });
        const path = `/api/project/inbound-webhooks/${webhookId}?${params.toString()}`;

        return this.mcidHttpService.patch(path, dto, McidProjectWebhookSchema);
    }

    /**
     * Rotates the signing secret of a project inbound webhook.
     */
    async rotateSecret(
        webhookId: string,
        serverId?: string,
    ): Promise<McidRotatedSecretDto> {
        const targetServerId =
            serverId ?? this.mcidHttpService.getConfig().serverId;
        const params = new URLSearchParams();
        if (targetServerId) {
            params.set('serverId', targetServerId);
        }
        const qs = params.toString();
        const path = `/api/project/inbound-webhooks/${webhookId}/rotate-secret${qs ? `?${qs}` : ''}`;

        return this.mcidHttpService.post(path, {}, McidRotatedSecretSchema);
    }
}
