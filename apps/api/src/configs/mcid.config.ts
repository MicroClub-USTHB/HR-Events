import { registerAs } from '@nestjs/config';
import { AppEnvSchema } from '@app/dtos/app.env.dto';

export interface IMcidConfig {
    baseUrl: string;
    apiKey: string;
    projectId: string;
    serverId: string;
    redirectUri: string;
    timeoutMs: number;
}

export default registerAs('mcid', (): IMcidConfig => {
    const env = AppEnvSchema.parse(process.env);

    return {
        baseUrl: env.MCID_BASE_URL,
        apiKey: env.MCID_API_KEY ?? 'dev_mcid_api_key',
        projectId: env.MCID_PROJECT_ID,
        serverId: env.MCID_SERVER_ID,
        redirectUri: env.MCID_REDIRECT_URI,
        timeoutMs: 10000,
    };
});
