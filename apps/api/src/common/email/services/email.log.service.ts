import { randomBytes } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import type {
    IEmailSender,
    IEmailSendOptions,
    IEmailSendResult,
} from '@common/email/interfaces/email.interface';

@Injectable()
export class EmailLogService implements IEmailSender {
    private readonly logger = new Logger(EmailLogService.name);

    async send(options: IEmailSendOptions): Promise<IEmailSendResult> {
        const rand = randomBytes(4).toString('hex');
        const messageId = `log-${Date.now()}-${rand}`;

        this.logger.log(
            `[Email:log] Message ${messageId} sent with subject: "${options.subject}"`,
        );

        return {
            success: true,
            messageId,
        };
    }
}
