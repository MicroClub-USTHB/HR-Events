import { ConfigModule, registerAs } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { EmailModule } from '@common/email/email.module';
import { EMAIL_SENDER_TOKEN } from '@common/email/interfaces/email.interface';
import { EmailLogService } from '@common/email/services/email.log.service';
import { EmailHttpService } from '@common/email/services/email.http.service';

function compileWith(
    env: string,
    provider: string,
    http?: Record<string, unknown>,
): Promise<unknown> {
    return Test.createTestingModule({
        imports: [
            ConfigModule.forRoot({
                isGlobal: true,
                ignoreEnvFile: true,
                load: [
                    registerAs('app', () => ({ env })),
                    registerAs('email', () => ({ provider, http })),
                ],
            }),
            EmailModule,
        ],
    }).compile();
}

describe('EmailModule', () => {
    it('provides the log sender outside production', async () => {
        const moduleRef = (await compileWith('development', 'log')) as {
            get: (token: symbol) => unknown;
        };

        expect(moduleRef.get(EMAIL_SENDER_TOKEN)).toBeInstanceOf(
            EmailLogService,
        );
    });

    it('refuses to start in production with the log sender', async () => {
        await expect(compileWith('production', 'log')).rejects.toThrow(
            'Refusing to start in production with EMAIL_PROVIDER=log',
        );
    });

    it.each(['development', 'production'])(
        'refuses a provider that is not implemented (%s)',
        async env => {
            await expect(compileWith(env, 'gmail')).rejects.toThrow(
                'EMAIL_PROVIDER=gmail is not implemented yet',
            );
        },
    );

    const httpConfig = {
        apiKey: 'k',
        baseUrl: 'https://email-api.test/v1',
        from: 'HR <hr@club.test>',
        timeoutMs: 5000,
    };

    it.each(['development', 'production'])(
        'provides the HTTP sender in %s',
        async env => {
            const moduleRef = (await compileWith(env, 'http', httpConfig)) as {
                get: (token: symbol) => unknown;
            };

            expect(moduleRef.get(EMAIL_SENDER_TOKEN)).toBeInstanceOf(
                EmailHttpService,
            );
        },
    );

    it('refuses the http provider without its settings', async () => {
        await expect(compileWith('production', 'http')).rejects.toThrow(
            'EMAIL_PROVIDER=http needs EMAIL_HTTP_API_KEY and EMAIL_FROM',
        );
    });
});
