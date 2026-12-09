import { afterEach, describe, expect, it, vi } from 'vitest';
import { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { WorkerService } from '@common/worker/services/worker.service';
import type { FormDomain } from '@modules/form/domains/form.domain';
import type { SubmissionDomain } from '@modules/submission/domains/submission.domain';
import { SubmissionPullWorkerService } from '@modules/submission/services/submission.pull-worker.service';

describe('SubmissionPullWorkerService', () => {
    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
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

    it('logs a failed pull without the error message, which can carry submitted answers', async () => {
        const warn = vi
            .spyOn(Logger.prototype, 'warn')
            .mockImplementation(() => undefined);
        const submissionDomain = {
            pullSubmissions: vi
                .fn()
                .mockRejectedValue(
                    new Error(
                        'Failed query: insert into "submissions" params: amina@example.com',
                    ),
                ),
        };
        const formDomain = {
            findFormsWithLinkedWebhooks: vi
                .fn()
                .mockResolvedValue([{ id: 'form-1' }]),
        };
        const service = new SubmissionPullWorkerService(
            { registerIntervalJob: vi.fn() } as unknown as WorkerService,
            { getOrThrow: vi.fn() } as unknown as ConfigService,
            submissionDomain as unknown as SubmissionDomain,
            formDomain as unknown as FormDomain,
        );

        await service.processPendingPulls();

        const output = warn.mock.calls.flat().map(String).join('\n');
        expect(output).toContain('form-1');
        expect(output).not.toContain('amina@example.com');
    });

    it('logs a failed scheduled run without the error message', async () => {
        const error = vi
            .spyOn(Logger.prototype, 'error')
            .mockImplementation(() => undefined);
        const configService = {
            getOrThrow: vi
                .fn()
                .mockReturnValue({ enabled: true, pullIntervalSeconds: 60 }),
        } as unknown as ConfigService;
        const workerService = new WorkerService(configService);
        const service = new SubmissionPullWorkerService(
            workerService,
            configService,
            { pullSubmissions: vi.fn() } as unknown as SubmissionDomain,
            {
                findFormsWithLinkedWebhooks: vi
                    .fn()
                    .mockRejectedValue(
                        new Error(
                            'Failed query: insert into "persons" params: amina@example.com',
                        ),
                    ),
            } as unknown as FormDomain,
        );
        service.onModuleInit();

        await workerService.executeJobTick('submission-pull');

        const output = error.mock.calls.flat().map(String).join('\n');
        expect(output).toContain('Error');
        expect(output).not.toContain('amina@example.com');
    });
});
