import { ConfigModule, registerAs } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { EmailModule } from '@common/email/email.module';
import { EMAIL_SENDER_TOKEN } from '@common/email/interfaces/email.interface';
import { EmailHttpService } from '@common/email/services/email.http.service';
import { EmailLogService } from '@common/email/services/email.log.service';
import { EmailSmtpService } from '@common/email/services/email.smtp.service';

function compileWith(
    env: string,
    email: Record<string, unknown>,
): Promise<{ get: (token: symbol) => unknown }> {
    return Test.createTestingModule({
        imports: [
            ConfigModule.forRoot({
                isGlobal: true,
                ignoreEnvFile: true,
                load: [
                    registerAs('app', () => ({ env })),
                    registerAs('email', () => email),
                ],
            }),
            EmailModule,
        ],
    })
        .compile()
        .then(
            moduleRef =>
                moduleRef as unknown as { get: (t: symbol) => unknown },
        );
}

const from = 'microclub <noreply@bortocall.com>';
const http = {
    apiKey: 'k',
    baseUrl: 'https://email-api.test/v1',
    timeoutMs: 5000,
};
const smtp = { host: 'smtp.test', port: 587, tls: 'starttls', timeoutMs: 5000 };

describe('EmailModule', () => {
    it('provides the log sender outside production', async () => {
        const moduleRef = await compileWith('development', { provider: 'log' });

        expect(moduleRef.get(EMAIL_SENDER_TOKEN)).toBeInstanceOf(
            EmailLogService,
        );
    });

    it('refuses to start in production with the log sender', async () => {
        await expect(
            compileWith('production', { provider: 'log' }),
        ).rejects.toThrow(
            'Refusing to start in production with EMAIL_PROVIDER=log',
        );
    });

    it.each(['development', 'production'])(
        'provides the HTTP sender in %s',
        async env => {
            const moduleRef = await compileWith(env, {
                provider: 'http',
                from,
                http,
            });

            expect(moduleRef.get(EMAIL_SENDER_TOKEN)).toBeInstanceOf(
                EmailHttpService,
            );
        },
    );

    it.each(['development', 'production'])(
        'provides the SMTP sender in %s',
        async env => {
            const moduleRef = await compileWith(env, {
                provider: 'smtp',
                from,
                smtp,
            });

            expect(moduleRef.get(EMAIL_SENDER_TOKEN)).toBeInstanceOf(
                EmailSmtpService,
            );
        },
    );

    it.each([
        ['without its api settings', { provider: 'http', from }],
        ['without a sender', { provider: 'http', http }],
    ])('refuses the http provider %s', async (_name, email) => {
        await expect(compileWith('production', email)).rejects.toThrow(
            'EMAIL_PROVIDER=http needs EMAIL_HTTP_API_KEY and EMAIL_FROM',
        );
    });

    it.each([
        ['without its server settings', { provider: 'smtp', from }],
        ['without a sender', { provider: 'smtp', smtp }],
    ])('refuses the smtp provider %s', async (_name, email) => {
        await expect(compileWith('production', email)).rejects.toThrow(
            'EMAIL_PROVIDER=smtp needs EMAIL_SMTP_HOST and EMAIL_FROM',
        );
    });
});
