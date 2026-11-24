import { registerAs } from '@nestjs/config';
import { AppEnvSchema } from '@app/dtos/app.env.dto';

export interface IAppConfig {
    env: 'development' | 'test' | 'production';
    http: { port: number; trustProxyHops: number };
    cors: { origin: string };
}

export default registerAs('app', (): IAppConfig => {
    const env = AppEnvSchema.parse(process.env);

    return {
        env: env.NODE_ENV,
        http: { port: env.PORT, trustProxyHops: env.TRUST_PROXY_HOPS },
        cors: { origin: env.WEB_ORIGIN },
    };
});
