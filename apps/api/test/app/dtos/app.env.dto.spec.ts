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

    describe('EMAIL_PROVIDER validation per type', () => {
        const http = {
            ...validBase,
            EMAIL_PROVIDER: 'http' as const,
            EMAIL_HTTP_API_KEY: 'http_key',
            EMAIL_FROM: 'microclub <noreply@bortocall.com>',
        };
        const smtp = {
            ...validBase,
            EMAIL_PROVIDER: 'smtp' as const,
            EMAIL_SMTP_HOST: 'smtp.bortocall.com',
            EMAIL_SMTP_USER: 'mailer',
            EMAIL_SMTP_PASSWORD: 's3cret',
            EMAIL_FROM: 'microclub <noreply@bortocall.com>',
        };

        it('rejects the removed gmail provider', () => {
            expect(() =>
                AppEnvSchema.parse({ ...validBase, EMAIL_PROVIDER: 'gmail' }),
            ).toThrow();
        });

        it('treats blank email variables like unset ones (compose passes empty strings)', () => {
            const blanks = {
                EMAIL_FROM: '',
                EMAIL_HTTP_API_KEY: '',
                EMAIL_SMTP_HOST: '',
                EMAIL_SMTP_USER: '',
                EMAIL_SMTP_PASSWORD: '',
            };

            expect(() =>
                AppEnvSchema.parse({
                    ...validBase,
                    EMAIL_PROVIDER: 'log',
                    ...blanks,
                }),
            ).not.toThrow();
            expect(() =>
                AppEnvSchema.parse({
                    ...smtp,
                    EMAIL_HTTP_API_KEY: '',
                }),
            ).not.toThrow();
            expect(() =>
                AppEnvSchema.parse({ ...smtp, EMAIL_SMTP_HOST: '' }),
            ).toThrow('EMAIL_SMTP_HOST');
        });

        it('log needs nothing else', () => {
            expect(() =>
                AppEnvSchema.parse({ ...validBase, EMAIL_PROVIDER: 'log' }),
            ).not.toThrow();
        });

        describe('http', () => {
            it('accepts a key and a sender, with the default base url', () => {
                const parsed = AppEnvSchema.parse(http);
                expect(parsed.EMAIL_PROVIDER).toBe('http');
                expect(parsed.EMAIL_HTTP_BASE_URL).toBe(
                    'https://app.bortocall.org/v1',
                );
            });

            it.each(['EMAIL_HTTP_API_KEY', 'EMAIL_FROM'])(
                'requires %s',
                name => {
                    const { [name]: _removed, ...rest } = http as Record<
                        string,
                        string
                    >;

                    expect(() => AppEnvSchema.parse(rest)).toThrow(name);
                },
            );

            it('does not ask for any smtp setting', () => {
                expect(() => AppEnvSchema.parse(http)).not.toThrow();
            });
        });

        describe('smtp', () => {
            it('accepts host, login and sender, with port 587 and STARTTLS by default', () => {
                const parsed = AppEnvSchema.parse(smtp);
                expect(parsed.EMAIL_SMTP_PORT).toBe(587);
                expect(parsed.EMAIL_SMTP_TLS).toBe('starttls');
            });

            it.each(['EMAIL_SMTP_HOST', 'EMAIL_FROM'])('requires %s', name => {
                const { [name]: _removed, ...rest } = smtp as Record<
                    string,
                    string
                >;

                expect(() => AppEnvSchema.parse(rest)).toThrow(name);
            });

            it('does not ask for any http setting', () => {
                expect(() => AppEnvSchema.parse(smtp)).not.toThrow();
            });

            it.each([
                ['EMAIL_SMTP_USER', 'EMAIL_SMTP_PASSWORD'],
                ['EMAIL_SMTP_PASSWORD', 'EMAIL_SMTP_USER'],
            ])('needs %s and %s together', (kept, removed) => {
                const { [removed]: _removed, ...rest } = smtp as Record<
                    string,
                    string
                >;

                expect(() => AppEnvSchema.parse(rest)).toThrow(removed);
                expect(rest[kept]).toBeDefined();
            });

            it('allows a relay without login', () => {
                const {
                    EMAIL_SMTP_USER: _user,
                    EMAIL_SMTP_PASSWORD: _password,
                    ...relay
                } = smtp;

                expect(() => AppEnvSchema.parse(relay)).not.toThrow();
            });

            it.each([['tls'], ['starttls'], ['none']])(
                'accepts EMAIL_SMTP_TLS=%s outside production',
                tls => {
                    expect(() =>
                        AppEnvSchema.parse({ ...smtp, EMAIL_SMTP_TLS: tls }),
                    ).not.toThrow();
                },
            );

            it('rejects an unknown EMAIL_SMTP_TLS value', () => {
                expect(() =>
                    AppEnvSchema.parse({ ...smtp, EMAIL_SMTP_TLS: 'ssl' }),
                ).toThrow();
            });

            it('refuses unencrypted smtp in production', () => {
                expect(() =>
                    AppEnvSchema.parse({
                        ...smtp,
                        NODE_ENV: 'production',
                        EMAIL_SMTP_TLS: 'none',
                        MCID_API_KEY: 'real',
                        SECRETS_ENCRYPTION_KEY: 'a'.repeat(64),
                        SESSION_SECRET: 'x'.repeat(40),
                    }),
                ).toThrow('EMAIL_SMTP_TLS');
            });
        });
    });
});
