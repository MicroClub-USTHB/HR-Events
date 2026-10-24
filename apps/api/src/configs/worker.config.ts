import { registerAs } from '@nestjs/config';
import { AppEnvSchema } from '@app/dtos/app.env.dto';

export interface IWorkerConfig {
    enabled: boolean;
    queueIntervalSeconds: number;
    pullIntervalSeconds: number;
}

export default registerAs('worker', (): IWorkerConfig => {
    const env = AppEnvSchema.parse(process.env);

    return {
        enabled: env.WORKERS_ENABLED,
        queueIntervalSeconds: env.QUEUE_INTERVAL_SECONDS,
        pullIntervalSeconds: env.PULL_INTERVAL_SECONDS,
    };
});
