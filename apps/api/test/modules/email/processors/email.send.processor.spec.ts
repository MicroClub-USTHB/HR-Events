import { ConfigService } from '@nestjs/config';
import { EmailSendJobName } from '@modules/email/constants/email.constant';
import type { EmailSendDomain } from '@modules/email/domains/email.send.domain';
import type { WorkerService } from '@common/worker/services/worker.service';
import { EmailSendProcessor } from '@modules/email/processors/email.send.processor';

describe('EmailSendProcessor', () => {
    const workerService = {
        registerIntervalJob: vi.fn(),
    };
    const emailSendDomain = {
        processDueBatch: vi.fn(),
    };
    const configService = {
        getOrThrow: vi.fn(() => ({ queueIntervalSeconds: 10 })),
    };
    const processor = new EmailSendProcessor(
        workerService as unknown as WorkerService,
        emailSendDomain as unknown as EmailSendDomain,
        configService as unknown as ConfigService,
    );

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('registers an interval job that processes a due batch', () => {
        processor.onModuleInit();

        expect(configService.getOrThrow).toHaveBeenCalledWith('worker');
        expect(workerService.registerIntervalJob).toHaveBeenCalledWith(
            EmailSendJobName,
            10,
            expect.any(Function),
        );
        const job = workerService.registerIntervalJob.mock.calls[0][2];
        void job();
        expect(emailSendDomain.processDueBatch).toHaveBeenCalled();
    });
});
