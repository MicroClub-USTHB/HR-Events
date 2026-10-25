import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EMAIL_SENDER_TOKEN } from '@common/email/interfaces/email.interface';
import { EmailLogService } from '@common/email/services/email.log.service';
import type { IAppConfig } from '@configs/app.config';
import type { IEmailConfig } from '@configs/email.config';

@Module({
    providers: [
        EmailLogService,
        {
            provide: EMAIL_SENDER_TOKEN,
            useFactory: (
                configService: ConfigService,
                logSender: EmailLogService,
            ) => {
                const appConfig = configService.getOrThrow<IAppConfig>('app');
                const emailConfig =
                    configService.getOrThrow<IEmailConfig>('email');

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
            inject: [ConfigService, EmailLogService],
        },
    ],
    exports: [EMAIL_SENDER_TOKEN, EmailLogService],
})
export class EmailModule {}
