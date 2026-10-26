import { Injectable } from '@nestjs/common';
import type {
    McidCreatedWebhookDto,
    McidProjectWebhookDto,
    McidRotatedSecretDto,
    McidSubmissionDto,
    McidSubmissionListDto,
} from '@common/mcid/dtos/mcid.dto';
import {
    McidCreatedWebhookSchema,
    McidProjectWebhookListSchema,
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
    async listProjectWebhooks(): Promise<McidProjectWebhookDto[]> {
        return this.mcidHttpService.get(
            '/api/project/inbound-webhooks',
            McidProjectWebhookListSchema,
        );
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
        },
    ): Promise<McidSubmissionListDto> {
        const params = new URLSearchParams();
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
    ): Promise<McidSubmissionDto> {
        return this.mcidHttpService.get(
            `/api/project/inbound-webhooks/${webhookId}/submissions/${submissionId}`,
            McidSubmissionSchema,
        );
    }

    /**
     * Creates a new project inbound webhook.
     */
    async createProjectWebhook(dto: {
        name: string;
        slug: string;
        schema: Record<string, unknown>;
        allowedRoleIds?: string[];
    }): Promise<McidCreatedWebhookDto> {
        return this.mcidHttpService.post(
            '/api/project/inbound-webhooks',
            dto,
            McidCreatedWebhookSchema,
        );
    }

    /**
     * Rotates the signing secret of a project inbound webhook.
     */
    async rotateSecret(webhookId: string): Promise<McidRotatedSecretDto> {
        return this.mcidHttpService.post(
            `/api/project/inbound-webhooks/${webhookId}/rotate-secret`,
            {},
            McidRotatedSecretSchema,
        );
    }
}
