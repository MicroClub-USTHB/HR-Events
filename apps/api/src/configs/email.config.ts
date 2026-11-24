import { registerAs } from '@nestjs/config';
import { AppEnvSchema } from '@app/dtos/app.env.dto';

export interface IEmailConfig {
    provider: 'log' | 'gmail' | 'http';
    http?: {
        apiKey: string;
        baseUrl: string;
        from: string;
        timeoutMs: number;
    };
}

export default registerAs('email', (): IEmailConfig => {
    const env = AppEnvSchema.parse(process.env);

    return {
        provider: env.EMAIL_PROVIDER,
        http:
            env.EMAIL_HTTP_API_KEY && env.EMAIL_FROM
                ? {
                      apiKey: env.EMAIL_HTTP_API_KEY,
                      baseUrl: env.EMAIL_HTTP_BASE_URL.replace(/\/+$/, ''),
                      from: env.EMAIL_FROM,
                      timeoutMs: 10000,
                  }
                : undefined,
    };
});
