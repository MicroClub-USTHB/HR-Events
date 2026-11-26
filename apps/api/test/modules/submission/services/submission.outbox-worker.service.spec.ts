import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ConfigService } from '@nestjs/config';
import { WorkerService } from '@common/worker/services/worker.service';
import type { SubmissionDomain } from '@modules/submission/domains/submission.domain';
import { SubmissionOutboxWorkerService } from '@modules/submission/services/submission.outbox-worker.service';

describe('SubmissionOutboxWorkerService', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it('is scheduled by the worker, which starts its timers on bootstrap', async () => {
        vi.useFakeTimers();
        const configService = {
            getOrThrow: vi.fn().mockReturnValue({
                enabled: true,
                queueIntervalSeconds: 15,
            }),
        } as unknown as ConfigService;
        const submissionDomain = {
            processPendingOutbox: vi.fn().mockResolvedValue(undefined),
        };
        const workerService = new WorkerService(configService);
        const service = new SubmissionOutboxWorkerService(
            workerService,
            configService,
            submissionDomain as unknown as SubmissionDomain,
        );

        // Nest runs every onModuleInit before any onApplicationBootstrap.
        service.onModuleInit();
        workerService.onApplicationBootstrap();
        await vi.advanceTimersByTimeAsync(15_000);

        expect(submissionDomain.processPendingOutbox).toHaveBeenCalledTimes(1);
        await workerService.onApplicationShutdown();
    });
});
