import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
    IEmailSender,
    IEmailSendOptions,
    IEmailSendResult,
} from '@common/email/interfaces/email.interface';
import type { IEmailConfig } from '@configs/email.config';

interface ISpreadAccepted {
    message_id?: string;
    accepted?: string[];
}

@Injectable()
export class EmailSpreadService implements IEmailSender {
    constructor(private readonly configService: ConfigService) {}

    // Read lazily: the sender is built for every provider, but only used for spread.
    private get spread(): NonNullable<IEmailConfig['spread']> {
        const { spread } = this.configService.getOrThrow<IEmailConfig>('email');
        if (!spread) {
            throw new Error(
                'EMAIL_PROVIDER=spread needs SPREAD_API_KEY and EMAIL_FROM',
            );
        }

        return spread;
    }

    private async errorCodeOf(response: Response): Promise<string | null> {
        try {
            const parsed = (await response.json()) as { code?: unknown };

            return typeof parsed.code === 'string' ? parsed.code : null;
        } catch {
            return null;
        }
    }

    /**
     * Sends one transactional email through Spread. Failures throw a message
     * that carries only the status and Spread's error code (never the key or
     * the recipient), because the send domain stores it as the last error.
     */
    async send(options: IEmailSendOptions): Promise<IEmailSendResult> {
        const spread = this.spread;
        const body = {
            from: spread.from,
            to: [options.to],
            subject: options.subject,
            html: options.html,
            category: 'transactional',
            ...(options.idempotencyKey
                ? { idempotency_key: options.idempotencyKey }
                : {}),
            ...(options.attachments?.length
                ? {
                      attachments: options.attachments.map(attachment => ({
                          filename: attachment.filename,
                          content: Buffer.from(attachment.content).toString(
                              'base64',
                          ),
                          ...(attachment.contentType
                              ? { content_type: attachment.contentType }
                              : {}),
                          inline: Boolean(attachment.contentId),
                          ...(attachment.contentId
                              ? { content_id: attachment.contentId }
                              : {}),
                      })),
                  }
                : {}),
        };

        let response: Response;
        try {
            response = await fetch(`${spread.baseUrl}/messages`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${spread.apiKey}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(body),
                signal: AbortSignal.timeout(spread.timeoutMs),
            });
        } catch (error) {
            throw new Error(
                `Spread request failed: ${error instanceof Error ? error.message : String(error)}`,
            );
        }

        if (!response.ok) {
            const code = await this.errorCodeOf(response);
            throw new Error(
                `Spread responded HTTP ${response.status}${code ? ` (${code})` : ''}`,
            );
        }

        const result = (await response.json()) as ISpreadAccepted;
        if (!result.accepted?.length) {
            return { success: false };
        }

        return { success: true, messageId: result.message_id };
    }
}
