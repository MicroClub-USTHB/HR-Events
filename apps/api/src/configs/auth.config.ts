import { registerAs } from '@nestjs/config';
import { AppEnvSchema } from '@app/dtos/app.env.dto';

export interface IAuthConfig {
    sessionSecret: string;
    sessionTtlSeconds: number;
    permissionCacheTtlSeconds: number;
    webLoginRedirect: string;
}

export default registerAs('auth', (): IAuthConfig => {
    const env = AppEnvSchema.parse(process.env);

    return {
        sessionSecret:
            env.NODE_ENV === 'development'
                ? (env.SESSION_SECRET ??
                  'dev_session_secret_0123456789abcdef0123456789abcdef')
                : (env.SESSION_SECRET ?? ''),
        sessionTtlSeconds: env.SESSION_TTL_SECONDS,
        permissionCacheTtlSeconds: env.PERMISSION_CACHE_TTL_SECONDS,
        webLoginRedirect: env.WEB_LOGIN_REDIRECT,
    };
});
