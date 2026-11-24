import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EMAIL_SENDER_TOKEN } from '@common/email/interfaces/email.interface';
import { EmailLogService } from '@common/email/services/email.log.service';
import { EmailSpreadService } from '@common/email/services/email.spread.service';
import type { IAppConfig } from '@configs/app.config';
import type { IEmailConfig } from '@configs/email.config';

@Module({
    providers: [
        EmailLogService,
        EmailSpreadService,
        {
            provide: EMAIL_SENDER_TOKEN,
            useFactory: (
                configService: ConfigService,
                logSender: EmailLogService,
                spreadSender: EmailSpreadService,
            ) => {
                const appConfig = configService.getOrThrow<IAppConfig>('app');
                const emailConfig =
                    configService.getOrThrow<IEmailConfig>('email');

                if (emailConfig.provider === 'spread') {
                    if (!emailConfig.spread) {
                        throw new Error(
                            'EMAIL_PROVIDER=spread needs SPREAD_API_KEY and EMAIL_FROM',
                        );
                    }

                    return spreadSender;
                }
                if (emailConfig.provider !== 'log') {
                    throw new Error(
                        `EMAIL_PROVIDER=${emailConfig.provider} is not implemented yet. Use "log" outside production.`,
                    );
                }
                if (appConfig.env === 'production') {
                    throw new Error(
                        'Refusing to start in production with EMAIL_PROVIDER=log. Configure a real email provider.',
                    );
                }

                return logSender;
            },
            inject: [ConfigService, EmailLogService, EmailSpreadService],
        },
    ],
    exports: [EMAIL_SENDER_TOKEN, EmailLogService],
})
export class EmailModule {}
