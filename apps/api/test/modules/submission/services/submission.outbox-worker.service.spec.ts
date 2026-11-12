import { describe, expect, it, vi } from 'vitest';
import type { ConfigService } from '@nestjs/config';
import type { WorkerService } from '@common/worker/services/worker.service';
import type { SubmissionDomain } from '@modules/submission/domains/submission.domain';
import { SubmissionOutboxWorkerService } from '@modules/submission/services/submission.outbox-worker.service';

describe('SubmissionOutboxWorkerService', () => {
    it('registers the submission-outbox interval job on bootstrap', async () => {
        const workerService = {
            registerIntervalJob: vi.fn(),
        };
        const configService = {
            getOrThrow: vi.fn().mockReturnValue({ queueIntervalSeconds: 15 }),
        };
        const submissionDomain = {
            processPendingOutbox: vi.fn().mockResolvedValue(undefined),
        };

        const service = new SubmissionOutboxWorkerService(
            workerService as unknown as WorkerService,
            configService as unknown as ConfigService,
            submissionDomain as unknown as SubmissionDomain,
        );

        service.onApplicationBootstrap();

        expect(configService.getOrThrow).toHaveBeenCalledWith('worker');
        expect(workerService.registerIntervalJob).toHaveBeenCalledWith(
            'submission-outbox',
            15,
            expect.any(Function),
        );

        // Execute the registered callback to test handler
        const handler = workerService.registerIntervalJob.mock
            .calls[0]?.[2] as () => Promise<void>;
        await handler();

        expect(submissionDomain.processPendingOutbox).toHaveBeenCalled();
    });
});
