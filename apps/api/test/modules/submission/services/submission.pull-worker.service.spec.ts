import { describe, expect, it, vi } from 'vitest';
import type { ConfigService } from '@nestjs/config';
import type { WorkerService } from '@common/worker/services/worker.service';
import type { FormDomain } from '@modules/form/domains/form.domain';
import type { SubmissionDomain } from '@modules/submission/domains/submission.domain';
import { SubmissionPullWorkerService } from '@modules/submission/services/submission.pull-worker.service';

describe('SubmissionPullWorkerService', () => {
    it('registers the submission-pull interval job on bootstrap', async () => {
        const workerService = {
            registerIntervalJob: vi.fn(),
        };
        const configService = {
            getOrThrow: vi.fn().mockReturnValue({ pullIntervalSeconds: 60 }),
        };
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

        const service = new SubmissionPullWorkerService(
            workerService as unknown as WorkerService,
            configService as unknown as ConfigService,
            submissionDomain as unknown as SubmissionDomain,
            formDomain as unknown as FormDomain,
        );

        service.onApplicationBootstrap();

        expect(configService.getOrThrow).toHaveBeenCalledWith('worker');
        expect(workerService.registerIntervalJob).toHaveBeenCalledWith(
            'submission-pull',
            60,
            expect.any(Function),
        );

        const handler = workerService.registerIntervalJob.mock
            .calls[0]?.[2] as () => Promise<void>;
        await handler();

        expect(formDomain.findFormsWithLinkedWebhooks).toHaveBeenCalled();
        expect(submissionDomain.pullSubmissions).toHaveBeenCalledWith(
            'form-1',
            true,
        );
    });

    it('continues to next form if a pull fails', async () => {
        const workerService = {
            registerIntervalJob: vi.fn(),
        };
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
            workerService as unknown as WorkerService,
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
