import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EMAIL_SENDER_TOKEN } from '@common/email/interfaces/email.interface';
import { EmailHttpService } from '@common/email/services/email.http.service';
import { EmailLogService } from '@common/email/services/email.log.service';
import { EmailSmtpService } from '@common/email/services/email.smtp.service';
import { EmailMimeUtil } from '@common/email/utils/email.mime.util';
import type { IAppConfig } from '@configs/app.config';
import type { IEmailConfig } from '@configs/email.config';

@Module({
    providers: [
        EmailLogService,
        EmailHttpService,
        EmailSmtpService,
        EmailMimeUtil,
        {
            provide: EMAIL_SENDER_TOKEN,
            useFactory: (
                configService: ConfigService,
                logSender: EmailLogService,
                httpSender: EmailHttpService,
                smtpSender: EmailSmtpService,
            ) => {
                const appConfig = configService.getOrThrow<IAppConfig>('app');
                const emailConfig =
                    configService.getOrThrow<IEmailConfig>('email');

                if (emailConfig.provider === 'http') {
                    if (!emailConfig.http || !emailConfig.from) {
                        throw new Error(
                            'EMAIL_PROVIDER=http needs EMAIL_HTTP_API_KEY and EMAIL_FROM',
                        );
                    }

                    return httpSender;
                }
                if (emailConfig.provider === 'smtp') {
                    if (!emailConfig.smtp || !emailConfig.from) {
                        throw new Error(
                            'EMAIL_PROVIDER=smtp needs EMAIL_SMTP_HOST and EMAIL_FROM',
                        );
                    }

                    return smtpSender;
                }
                if (appConfig.env === 'production') {
                    throw new Error(
                        'Refusing to start in production with EMAIL_PROVIDER=log. Set EMAIL_PROVIDER=http or smtp.',
                    );
                }

                return logSender;
            },
            inject: [
                ConfigService,
                EmailLogService,
                EmailHttpService,
                EmailSmtpService,
            ],
        },
    ],
    exports: [EMAIL_SENDER_TOKEN, EmailLogService],
})
export class EmailModule {}
