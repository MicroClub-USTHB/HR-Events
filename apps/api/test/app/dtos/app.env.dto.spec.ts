import { AppEnvSchema } from '@app/dtos/app.env.dto';

describe('AppEnvSchema', () => {
    const validBase = {
        DATABASE_URL: 'postgres://postgres:postgres@localhost:5432/hr_events',
    };

    it('parses valid development environment', () => {
        const parsed = AppEnvSchema.parse(validBase);
        expect(parsed.NODE_ENV).toBe('development');
        expect(parsed.PORT).toBe(4000);
    });

    it('rejects invalid SECRETS_ENCRYPTION_KEY format (not 64 hex)', () => {
        expect(() =>
            AppEnvSchema.parse({
                ...validBase,
                SECRETS_ENCRYPTION_KEY: 'too-short',
            }),
        ).toThrow('SECRETS_ENCRYPTION_KEY must be a 64-character hex string');
    });

    it('rejects missing or default keys in production', () => {
        expect(() =>
            AppEnvSchema.parse({
                ...validBase,
                NODE_ENV: 'production',
            }),
        ).toThrow(
            'MCID_API_KEY is required and cannot use dev default in production',
        );

        expect(() =>
            AppEnvSchema.parse({
                ...validBase,
                NODE_ENV: 'production',
                MCID_API_KEY: 'real_mcid_api_key',
            }),
        ).toThrow(
            'SECRETS_ENCRYPTION_KEY is required and cannot use dev default in production',
        );
    });

    it('accepts valid production environment with custom keys', () => {
        const prodKey = 'a'.repeat(64);
        const parsed = AppEnvSchema.parse({
            ...validBase,
            NODE_ENV: 'production',
            MCID_API_KEY: 'prod_api_key_xyz',
            SECRETS_ENCRYPTION_KEY: prodKey,
        });

        expect(parsed.NODE_ENV).toBe('production');
        expect(parsed.MCID_API_KEY).toBe('prod_api_key_xyz');
        expect(parsed.SECRETS_ENCRYPTION_KEY).toBe(prodKey);
    });
});
