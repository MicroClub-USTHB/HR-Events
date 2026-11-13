import type { OnModuleInit } from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { IWorkerConfig } from '@configs/worker.config';
import { WorkerService } from '@common/worker/services/worker.service';
import { EmailSendJobName } from '@modules/email/constants/email.constant';
import { EmailSendDomain } from '@modules/email/domains/email.send.domain';

@Injectable()
export class EmailSendProcessor implements OnModuleInit {
    constructor(
        private readonly workerService: WorkerService,
        private readonly emailSendDomain: EmailSendDomain,
        private readonly configService: ConfigService,
    ) {}

    onModuleInit(): void {
        const config = this.configService.getOrThrow<IWorkerConfig>('worker');
        this.workerService.registerIntervalJob(
            EmailSendJobName,
            config.queueIntervalSeconds,
            async () => {
                await this.emailSendDomain.processDueBatch();
            },
        );
    }
}
