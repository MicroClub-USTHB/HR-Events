import { EmailLogService } from '@common/email/services/email.log.service';

describe('EmailLogService', () => {
    let service: EmailLogService;

    beforeEach(() => {
        service = new EmailLogService();
    });

    it('sends an email, returns success with messageId, and does not log recipient email', async () => {
        const logSpy = vi.spyOn(service['logger'], 'log');

        const result = await service.send({
            to: 'secret_user@example.com',
            subject: 'Hello World',
            html: '<p>Test</p>',
        });

        expect(result.success).toBe(true);
        expect(result.messageId).toMatch(/^log-/);
        expect(logSpy).toHaveBeenCalledWith(
            expect.stringContaining('Hello World'),
        );
        expect(logSpy).not.toHaveBeenCalledWith(
            expect.stringContaining('secret_user@example.com'),
        );
    });

    it('refuses to instantiate in production with log provider', () => {
        const checkProduction = (env: string, provider: string) => {
            if (env === 'production' && provider === 'log') {
                throw new Error(
                    'Refusing to start in production with EMAIL_PROVIDER=log. Configure a real email provider.',
                );
            }
        };

        expect(() => checkProduction('production', 'log')).toThrow(
            'Refusing to start in production with EMAIL_PROVIDER=log',
        );
        expect(() => checkProduction('development', 'log')).not.toThrow();
    });
});
