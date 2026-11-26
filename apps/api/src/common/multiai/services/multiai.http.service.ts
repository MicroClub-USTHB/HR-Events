import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
    IMultiaiEventPayload,
    IMultiaiPushResult,
} from '@common/multiai/interfaces/multiai.interface';
import type { IMultiaiConfig } from '@configs/multiai.config';

@Injectable()
export class MultiaiHttpService {
    private readonly config: IMultiaiConfig;

    constructor(private readonly configService: ConfigService) {
        this.config = this.configService.getOrThrow<IMultiaiConfig>('multiai');
    }

    /** Pushes one event to MultiAi. Never throws: failures come back as `ok: false`. */
    async pushEvent(
        payload: IMultiaiEventPayload,
    ): Promise<IMultiaiPushResult> {
        if (!this.config.enabled || !this.config.baseUrl) {
            return { ok: false, error: 'MultiAi sync is not configured' };
        }

        try {
            const response = await fetch(
                `${this.config.baseUrl}/internal/events`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-Service-Key': this.config.serviceKey ?? '',
                    },
                    body: JSON.stringify(payload),
                    signal: AbortSignal.timeout(this.config.timeoutMs),
                },
            );

            return response.ok
                ? { ok: true }
                : {
                      ok: false,
                      error: `MultiAi responded HTTP ${response.status}`,
                  };
        } catch (error) {
            return {
                ok: false,
                error: error instanceof Error ? error.message : String(error),
            };
        }
    }
}
