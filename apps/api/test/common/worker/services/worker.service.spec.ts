import { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { WorkerService } from '@common/worker/services/worker.service';

describe('WorkerService', () => {
    const createService = (enabled = true) => {
        const mockConfig = {
            getOrThrow: vi.fn().mockReturnValue({
                enabled,
                queueIntervalSeconds: 10,
                pullIntervalSeconds: 60,
            }),
        } as unknown as ConfigService;
        return new WorkerService(mockConfig);
    };

    it('registers and executes a job tick successfully', async () => {
        const service = createService(true);
        let executed = false;

        service.registerIntervalJob('test-job', 1, async () => {
            executed = true;
        });

        const ran = await service.executeJobTick('test-job');
        expect(ran).toBe(true);
        expect(executed).toBe(true);
    });

    it('skips a tick if the previous run is still active', async () => {
        const service = createService(true);
        let resolveFirstRun: () => void = () => {};
        const firstRunPromise = new Promise<void>(resolve => {
            resolveFirstRun = resolve;
        });

        let callCount = 0;
        service.registerIntervalJob('slow-job', 1, async () => {
            callCount++;
            await firstRunPromise;
        });

        // Launch first run
        const firstRunExecution = service.executeJobTick('slow-job');

        // Attempt second run while first is in-flight
        const secondRun = await service.executeJobTick('slow-job');
        expect(secondRun).toBe(false);
        expect(callCount).toBe(1);

        // Complete first run
        resolveFirstRun();
        await firstRunExecution;

        // Now a third run should execute
        const thirdRun = await service.executeJobTick('slow-job');
        expect(thirdRun).toBe(true);
        expect(callCount).toBe(2);
    });

    it('does nothing when workers are disabled', async () => {
        const service = createService(false);
        let called = false;

        service.registerIntervalJob('disabled-job', 1, async () => {
            called = true;
        });

        const ran = await service.executeJobTick('disabled-job');
        expect(ran).toBe(false);
        expect(called).toBe(false);
    });

    it('waits for running jobs on shutdown before resolving', async () => {
        const service = createService(true);
        let finished = false;

        service.registerIntervalJob('shutdown-job', 1, async () => {
            await new Promise(resolve => setTimeout(resolve, 50));
            finished = true;
        });

        // Start job without awaiting immediately
        const runPromise = service.executeJobTick('shutdown-job');

        // Trigger shutdown while job is running
        await service.onApplicationShutdown();
        await runPromise;

        expect(finished).toBe(true);
    });

    it('handles job errors gracefully without crashing', async () => {
        const service = createService(true);

        service.registerIntervalJob('error-job', 1, async () => {
            throw new Error('Boom!');
        });

        const ran = await service.executeJobTick('error-job');
        expect(ran).toBe(true);
    });

    it('logs a failed job without the error message, which can carry personal data', async () => {
        const error = vi
            .spyOn(Logger.prototype, 'error')
            .mockImplementation(() => undefined);
        const service = createService(true);
        service.registerIntervalJob('leaky-job', 1, async () => {
            throw new Error(
                'Failed query: insert into "persons" params: amina@example.com',
            );
        });

        await service.executeJobTick('leaky-job');

        const output = error.mock.calls.flat().map(String).join('\n');
        expect(output).toContain('Error');
        expect(output).not.toContain('amina@example.com');
        error.mockRestore();
    });
});
