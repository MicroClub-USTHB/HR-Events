import { registerAs } from '@nestjs/config';
import { AppEnvSchema } from '@app/dtos/app.env.dto';

export interface ISecretConfig {
    encryptionKey: string;
}

export default registerAs('secret', (): ISecretConfig => {
    const env = AppEnvSchema.parse(process.env);

    return {
        encryptionKey:
            env.SECRETS_ENCRYPTION_KEY ??
            '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
    };
});
