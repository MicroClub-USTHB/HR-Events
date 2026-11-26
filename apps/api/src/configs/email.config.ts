import { registerAs } from '@nestjs/config';
import { AppEnvSchema } from '@app/dtos/app.env.dto';

export interface IEmailConfig {
    provider: 'log' | 'http' | 'smtp';
    /** Sender shown to recipients, e.g. "microclub <noreply@bortocall.com>". */
    from?: string;
    http?: {
        apiKey: string;
        baseUrl: string;
        timeoutMs: number;
    };
    smtp?: {
        host: string;
        port: number;
        /** `tls` = implicit TLS (465), `starttls` = upgrade after EHLO (587), `none` = plain (dev only). */
        tls: 'tls' | 'starttls' | 'none';
        user?: string;
        password?: string;
        timeoutMs: number;
        /** Internal knob for tests with a self-signed certificate; never set from the environment. */
        rejectUnauthorized?: boolean;
    };
}

export default registerAs('email', (): IEmailConfig => {
    const env = AppEnvSchema.parse(process.env);

    return {
        provider: env.EMAIL_PROVIDER,
        from: env.EMAIL_FROM,
        http: env.EMAIL_HTTP_API_KEY
            ? {
                  apiKey: env.EMAIL_HTTP_API_KEY,
                  baseUrl: env.EMAIL_HTTP_BASE_URL.replace(/\/+$/, ''),
                  timeoutMs: 10000,
              }
            : undefined,
        smtp: env.EMAIL_SMTP_HOST
            ? {
                  host: env.EMAIL_SMTP_HOST,
                  port: env.EMAIL_SMTP_PORT,
                  tls: env.EMAIL_SMTP_TLS,
                  user: env.EMAIL_SMTP_USER,
                  password: env.EMAIL_SMTP_PASSWORD,
                  timeoutMs: 10000,
              }
            : undefined,
    };
});
