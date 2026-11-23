import { registerAs } from '@nestjs/config';
import { AppEnvSchema } from '@app/dtos/app.env.dto';

export interface IMultiaiConfig {
    enabled: boolean;
    baseUrl?: string;
    serviceKey?: string;
    timeoutMs: number;
}

export default registerAs('multiai', (): IMultiaiConfig => {
    const env = AppEnvSchema.parse(process.env);

    return {
        enabled: Boolean(env.MULTIAI_BASE_URL && env.MULTIAI_SERVICE_KEY),
        baseUrl: env.MULTIAI_BASE_URL?.replace(/\/+$/, ''),
        serviceKey: env.MULTIAI_SERVICE_KEY,
        timeoutMs: 10000,
    };
});
