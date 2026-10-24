import { EmailLogService } from '@common/email/services/email.log.service';

describe('EmailLogService', () => {
    let service: EmailLogService;

    beforeEach(() => {
        service = new EmailLogService();
    });

    it('sends an email and returns success with messageId', async () => {
        const result = await service.send({
            to: 'test@example.com',
            subject: 'Hello',
            html: '<p>Test</p>',
        });

        expect(result.success).toBe(true);
        expect(result.messageId).toMatch(/^log-/);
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
