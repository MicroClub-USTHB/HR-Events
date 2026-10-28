import { Test } from '@nestjs/testing';

describe('AppModule in production', () => {
    const saved = { ...process.env };

    afterAll(() => {
        process.env = saved;
    });

    it(
        'exits with a clear error when EMAIL_PROVIDER=log',
        { timeout: 30000 },
        async () => {
            Object.assign(process.env, {
                NODE_ENV: 'production',
                DATABASE_URL: 'postgres://test:test@127.0.0.1:5999/test',
                MCID_API_KEY: 'a_real_production_key',
                SECRETS_ENCRYPTION_KEY:
                    'abcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcd',
                SESSION_SECRET:
                    'a_production_session_secret_0123456789abcdef0123456789',
                EMAIL_PROVIDER: 'log',
            });
            const { AppModule } = await import('@app/app.module');

            await expect(
                Test.createTestingModule({ imports: [AppModule] }).compile(),
            ).rejects.toThrow('Refusing to start in production');
        },
    );
});
