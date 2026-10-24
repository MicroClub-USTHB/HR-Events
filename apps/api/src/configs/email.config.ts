import { registerAs } from '@nestjs/config';
import { AppEnvSchema } from '@app/dtos/app.env.dto';

export interface IEmailConfig {
    provider: 'log' | 'gmail';
}

export default registerAs('email', (): IEmailConfig => {
    const env = AppEnvSchema.parse(process.env);

    return {
        provider: env.EMAIL_PROVIDER,
    };
});
