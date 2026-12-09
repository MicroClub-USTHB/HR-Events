import type {
    OnApplicationBootstrap,
    OnApplicationShutdown,
} from '@nestjs/common';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import type { IWorkerConfig } from '@configs/worker.config';

export interface IRegisteredJob {
    name: string;
    intervalMs: number;
    handler: () => Promise<void>;
    isRunning: boolean;
    activePromise: Promise<void> | null;
    timer: NodeJS.Timeout | null;
}

@Injectable()
export class WorkerService
    implements OnApplicationBootstrap, OnApplicationShutdown
{
    private readonly logger = new Logger(WorkerService.name);
    private readonly enabled: boolean;
    private readonly jobs = new Map<string, IRegisteredJob>();
    private isShuttingDown = false;

    constructor(private readonly configService: ConfigService) {
        const config = this.configService.getOrThrow<IWorkerConfig>('worker');
        this.enabled = config.enabled;
    }

    /**
     * Registers a named interval job.
     */
    registerIntervalJob(
        name: string,
        intervalSeconds: number,
        handler: () => Promise<void>,
    ): void {
        if (this.jobs.has(name)) {
            this.logger.warn(`Job "${name}" already registered; replacing.`);
        }

        this.jobs.set(name, {
            name,
            intervalMs: Math.max(1, intervalSeconds) * 1000,
            handler,
            isRunning: false,
            activePromise: null,
            timer: null,
        });
    }

    /**
     * Executes one tick of a job with skip-if-busy semantics.
     * Public for explicit manual invocation in tests.
     */
    async executeJobTick(name: string): Promise<boolean> {
        const job = this.jobs.get(name);
        if (!job) {
            return false;
        }

        if (this.isShuttingDown || !this.enabled) {
            return false;
        }

        if (job.isRunning) {
            this.logger.debug(
                `Job "${name}" tick skipped: previous run is still active.`,
            );
            return false;
        }

        job.isRunning = true;
        const task = (async () => {
            try {
                await job.handler();
            } catch (error) {
                this.logger.error(
                    `Job "${name}" failed during run: ${AppBaseException.describeForLog(error)}`,
                );
            } finally {
                job.isRunning = false;
                job.activePromise = null;
            }
        })();

        job.activePromise = task;
        await task;
        return true;
    }

    onApplicationBootstrap(): void {
        if (!this.enabled) {
            this.logger.log('Workers are disabled (WORKERS_ENABLED=false).');
            return;
        }

        for (const [name, job] of this.jobs) {
            job.timer = setInterval(() => {
                void this.executeJobTick(name);
            }, job.intervalMs);
            this.logger.log(
                `Scheduled job "${name}" every ${job.intervalMs / 1000}s`,
            );
        }
    }

    async onApplicationShutdown(): Promise<void> {
        this.isShuttingDown = true;

        // Clear all timers
        for (const job of this.jobs.values()) {
            if (job.timer) {
                clearInterval(job.timer);
                job.timer = null;
            }
        }

        // Wait for all currently executing jobs to finish
        const runningJobs = Array.from(this.jobs.values())
            .map(job => job.activePromise)
            .filter((promise): promise is Promise<void> => promise !== null);

        if (runningJobs.length > 0) {
            this.logger.log(
                `Waiting for ${runningJobs.length} active worker job(s) to finish...`,
            );
            await Promise.all(runningJobs);
        }
    }
}
