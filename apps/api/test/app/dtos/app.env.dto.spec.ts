import { AppEnvSchema } from '@app/dtos/app.env.dto';

describe('AppEnvSchema', () => {
    const validBase = {
        NODE_ENV: 'development' as const,
        DATABASE_URL: 'postgres://postgres:postgres@localhost:5432/hr_events',
    };

    it('rejects missing NODE_ENV', () => {
        expect(() =>
            AppEnvSchema.parse({
                DATABASE_URL:
                    'postgres://postgres:postgres@localhost:5432/hr_events',
            }),
        ).toThrow();
    });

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

        expect(() =>
            AppEnvSchema.parse({
                ...validBase,
                NODE_ENV: 'production',
                MCID_API_KEY: 'real_mcid_api_key',
                SECRETS_ENCRYPTION_KEY: 'a'.repeat(64),
            }),
        ).toThrow(
            'SESSION_SECRET is required and cannot use dev default in non-development environments',
        );

        expect(() =>
            AppEnvSchema.parse({
                ...validBase,
                NODE_ENV: 'test',
            }),
        ).toThrow(
            'SESSION_SECRET is required and cannot use dev default in non-development environments',
        );
    });

    it('accepts valid production environment with custom keys', () => {
        const prodKey = 'a'.repeat(64);
        const parsed = AppEnvSchema.parse({
            ...validBase,
            NODE_ENV: 'production',
            MCID_API_KEY: 'prod_api_key_xyz',
            SECRETS_ENCRYPTION_KEY: prodKey,
            SESSION_SECRET: 'prod_session_secret_32_characters_long!',
        });

        expect(parsed.NODE_ENV).toBe('production');
        expect(parsed.MCID_API_KEY).toBe('prod_api_key_xyz');
        expect(parsed.SECRETS_ENCRYPTION_KEY).toBe(prodKey);
        expect(parsed.SESSION_SECRET).toBe(
            'prod_session_secret_32_characters_long!',
        );
        expect(parsed.SESSION_TTL_SECONDS).toBe(604800);
        expect(parsed.PERMISSION_CACHE_TTL_SECONDS).toBe(60);
        expect(parsed.WEB_LOGIN_REDIRECT).toBe(
            'http://localhost:3000/dashboard',
        );
    });

    describe('EMAIL_PROVIDER=http', () => {
        const http = {
            ...validBase,
            EMAIL_PROVIDER: 'http' as const,
            EMAIL_HTTP_API_KEY: 'http_key',
            EMAIL_FROM: 'HR Events <hr@club.test>',
        };

        it('accepts the http provider with its key and sender', () => {
            const parsed = AppEnvSchema.parse(http);
            expect(parsed.EMAIL_PROVIDER).toBe('http');
            expect(parsed.EMAIL_HTTP_BASE_URL).toBe(
                'https://app.bortocall.org/v1',
            );
        });

        it.each(['EMAIL_HTTP_API_KEY', 'EMAIL_FROM'])(
            'requires %s when the provider is http',
            name => {
                const { [name]: _removed, ...rest } = http as Record<
                    string,
                    string
                >;

                expect(() => AppEnvSchema.parse(rest)).toThrow(name);
            },
        );

        it('does not require them for the log provider', () => {
            expect(() =>
                AppEnvSchema.parse({ ...validBase, EMAIL_PROVIDER: 'log' }),
            ).not.toThrow();
        });
    });
});
