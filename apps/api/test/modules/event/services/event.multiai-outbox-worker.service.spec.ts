import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ConfigService } from '@nestjs/config';
import { WorkerService } from '@common/worker/services/worker.service';
import type { EventMultiaiSyncDomain } from '@modules/event/domains/event.multiai-sync.domain';
import { EventMultiaiOutboxWorkerService } from '@modules/event/services/event.multiai-outbox-worker.service';

describe('EventMultiaiOutboxWorkerService', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    function build(processPending: () => Promise<void>) {
        const configService = {
            getOrThrow: vi.fn().mockReturnValue({
                enabled: true,
                queueIntervalSeconds: 15,
            }),
        } as unknown as ConfigService;
        const workerService = new WorkerService(configService);
        const service = new EventMultiaiOutboxWorkerService(
            workerService,
            configService,
            { processPending } as unknown as EventMultiaiSyncDomain,
        );
        service.onModuleInit();
        workerService.onApplicationBootstrap();

        return workerService;
    }

    it('runs the sync on every queue interval tick', async () => {
        vi.useFakeTimers();
        const processPending = vi.fn().mockResolvedValue(undefined);
        const workerService = build(processPending);

        await vi.advanceTimersByTimeAsync(15_000);

        expect(processPending).toHaveBeenCalledTimes(1);
        await workerService.onApplicationShutdown();
    });

    it('keeps ticking after a tick throws', async () => {
        vi.useFakeTimers();
        const processPending = vi
            .fn()
            .mockRejectedValueOnce(new Error('boom'))
            .mockResolvedValue(undefined);
        const workerService = build(processPending);

        await vi.advanceTimersByTimeAsync(30_000);

        expect(processPending).toHaveBeenCalledTimes(2);
        await workerService.onApplicationShutdown();
    });
});
