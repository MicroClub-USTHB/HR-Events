import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ConfigService } from '@nestjs/config';
import { WorkerService } from '@common/worker/services/worker.service';
import type { FormDomain } from '@modules/form/domains/form.domain';
import type { SubmissionDomain } from '@modules/submission/domains/submission.domain';
import { SubmissionPullWorkerService } from '@modules/submission/services/submission.pull-worker.service';

describe('SubmissionPullWorkerService', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it('is scheduled by the worker, which starts its timers on bootstrap', async () => {
        vi.useFakeTimers();
        const configService = {
            getOrThrow: vi
                .fn()
                .mockReturnValue({ enabled: true, pullIntervalSeconds: 60 }),
        } as unknown as ConfigService;
        const submissionDomain = {
            pullSubmissions: vi.fn().mockResolvedValue({
                formId: 'form-1',
                newSubmissions: 1,
                skipped: 0,
                unlinked: 0,
                lastPulledAt: new Date().toISOString(),
            }),
        };
        const formDomain = {
            findFormsWithLinkedWebhooks: vi
                .fn()
                .mockResolvedValue([{ id: 'form-1' }]),
        };
        const workerService = new WorkerService(configService);
        const service = new SubmissionPullWorkerService(
            workerService,
            configService,
            submissionDomain as unknown as SubmissionDomain,
            formDomain as unknown as FormDomain,
        );

        // Nest runs every onModuleInit before any onApplicationBootstrap.
        service.onModuleInit();
        workerService.onApplicationBootstrap();
        await vi.advanceTimersByTimeAsync(60_000);

        expect(submissionDomain.pullSubmissions).toHaveBeenCalledWith(
            'form-1',
            true,
        );
        await workerService.onApplicationShutdown();
    });

    it('continues to next form if a pull fails', async () => {
        const configService = {
            getOrThrow: vi.fn().mockReturnValue({ pullIntervalSeconds: 60 }),
        };
        const submissionDomain = {
            pullSubmissions: vi
                .fn()
                .mockRejectedValueOnce(new Error('MCID down'))
                .mockResolvedValueOnce({
                    formId: 'form-2',
                    newSubmissions: 2,
                    skipped: 0,
                    unlinked: 0,
                    lastPulledAt: new Date().toISOString(),
                }),
        };
        const formDomain = {
            findFormsWithLinkedWebhooks: vi
                .fn()
                .mockResolvedValue([{ id: 'form-1' }, { id: 'form-2' }]),
        };

        const service = new SubmissionPullWorkerService(
            { registerIntervalJob: vi.fn() } as unknown as WorkerService,
            configService as unknown as ConfigService,
            submissionDomain as unknown as SubmissionDomain,
            formDomain as unknown as FormDomain,
        );

        await service.processPendingPulls();

        expect(submissionDomain.pullSubmissions).toHaveBeenCalledWith(
            'form-1',
            true,
        );
        expect(submissionDomain.pullSubmissions).toHaveBeenCalledWith(
            'form-2',
            true,
        );
    });
});
