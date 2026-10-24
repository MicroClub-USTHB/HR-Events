import { registerAs } from '@nestjs/config';
import { AppEnvSchema } from '@app/dtos/app.env.dto';

export interface IDatabaseConfig {
    url: string;
}

export default registerAs('database', (): IDatabaseConfig => {
    const env = AppEnvSchema.parse(process.env);

    return { url: env.DATABASE_URL };
});
