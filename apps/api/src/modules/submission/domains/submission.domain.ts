import { randomInt, randomUUID } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { McidResponseException } from '@common/mcid/exceptions/mcid.response.exception';
import { McidWebhookService } from '@common/mcid/services/mcid.webhook.service';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import { SecretService } from '@common/secret/services/secret.service';
import { FormClientRefFieldKey } from '@modules/form/constants/form.constant';
import { FormDomain } from '@modules/form/domains/form.domain';
import { OutboxWebhookWaitMs } from '@modules/submission/constants/submission.constant';
import type { SubmissionCreateRequestDto } from '@modules/submission/dtos/request/submission.create.request.dto';
import type { SubmitAnswersResponseDto } from '@modules/submission/dtos/submission.submit-response.dto';
import type { SubmissionStatusDto } from '@modules/submission/dtos/submission.status.dto';
import { SubmissionNotFoundException } from '@modules/submission/exceptions/submission.not-found.exception';
import { SubmissionValidationException } from '@modules/submission/exceptions/submission.validation.exception';
import type { IRegistrationOutbox } from '@modules/submission/interfaces/submission.registration-outbox.interface';
import type { ISubmission } from '@modules/submission/interfaces/submission.interface';
import { RegistrationOutboxRepository } from '@modules/submission/repositories/submission.registration-outbox.repository';
import { SubmissionRepository } from '@modules/submission/repositories/submission.repository';
import { SubmissionValidatorUtil } from '@modules/submission/utils/submission.validator.util';

@Injectable()
export class SubmissionDomain {
    private readonly logger = new Logger(SubmissionDomain.name);

    constructor(
        private readonly submissionRepository: SubmissionRepository,
        private readonly registrationOutboxRepository: RegistrationOutboxRepository,
        private readonly formDomain: FormDomain,
        private readonly submissionValidatorUtil: SubmissionValidatorUtil,
        private readonly secretService: SecretService,
        private readonly mcidWebhookService: McidWebhookService,
    ) {}

    async getListOffsetByStaff(
        params: IPaginationOffsetParams,
    ): Promise<IResponsePaginationReturn<ISubmission>> {
        return this.submissionRepository.findWithPaginationOffsetByStaff(
            params,
        );
    }

    async getOneById(id: string): Promise<ISubmission> {
        const submission = await this.submissionRepository.findOneById(id);
        if (!submission) {
            throw new SubmissionNotFoundException();
        }

        return submission;
    }

    async create(dto: SubmissionCreateRequestDto): Promise<ISubmission> {
        return this.submissionRepository.create(dto);
    }

    /**
     * Accepts submitted answers for an open form, validates them against the schema,
     * writes an outbox row, and initiates transmission without blocking the 202 response.
     */
    async submitAnswers(
        slug: string,
        answers: Record<string, unknown>,
    ): Promise<SubmitAnswersResponseDto> {
        const form = await this.formDomain.getOpenFormBySlug(slug);

        const validationErrors = this.submissionValidatorUtil.validate(
            form.fields,
            answers,
        );
        if (validationErrors.length > 0) {
            throw new SubmissionValidationException(validationErrors);
        }

        const clientRef = randomUUID();
        const payload: Record<string, unknown> = {
            ...answers,
            [FormClientRefFieldKey]: clientRef,
        };

        const row = await this.registrationOutboxRepository.create({
            formId: form.id,
            payload,
            idempotencyKey: clientRef,
        });

        void this.sendOutboxRow(row).catch(() => {
            // Background attempt failed; worker will retry on schedule
        });

        return { received: true };
    }

    /**
     * Returns registration outbox status for staff dashboard.
     */
    async getStatusByFormId(formId: string): Promise<SubmissionStatusDto> {
        const form = await this.formDomain.getOneById(formId);

        const [waitingCount, lastError] = await Promise.all([
            this.registrationOutboxRepository.countPendingByFormId(formId),
            this.registrationOutboxRepository.findLastErrorByFormId(formId),
        ]);

        return {
            formId,
            waitingCount,
            lastError,
            webhookInactive: form.webhookGoneAt !== null,
        };
    }

    /**
     * Processes one batch of pending outbox rows (called by outbox worker).
     */
    async processPendingOutbox(limit = 10): Promise<void> {
        const batch =
            await this.registrationOutboxRepository.claimPendingBatch(limit);
        if (!batch.length) {
            return;
        }

        for (const row of batch) {
            // One bad row (missing form, undecryptable secret) must not stall the batch;
            // its lock expires and the worker retries it later.
            await this.sendOutboxRow(row).catch((error: unknown) => {
                this.logger.error(
                    `Outbox row ${row.id} could not be sent: ${error instanceof Error ? error.name : 'Unknown error'}`,
                );
            });
        }
    }

    /**
     * Transmits a single outbox row to MCID with fresh HMAC signature.
     * Computes exponential backoff with jitter on error; never logs secrets or PII answers.
     */
    async sendOutboxRow(row: IRegistrationOutbox): Promise<void> {
        const form = await this.formDomain.getOneById(row.formId);
        if (!form.webhookId || !form.webhookSecretEnc) {
            const errorMsg = 'Form webhook is not linked';
            await this.registrationOutboxRepository.markFailed(
                row.id,
                errorMsg,
                new Date(Date.now() + OutboxWebhookWaitMs),
            );
            return;
        }

        // Gone webhook: MCID would answer 410 again. Wait locally; once HR
        // relinks or syncs (clearing webhookGoneAt) the next tick sends it.
        if (form.webhookGoneAt) {
            await this.registrationOutboxRepository.markFailed(
                row.id,
                'MCID webhook 410 Gone',
                new Date(Date.now() + OutboxWebhookWaitMs),
            );
            return;
        }

        const secret = this.secretService.decrypt(form.webhookSecretEnc);

        try {
            await this.mcidWebhookService.submitInboundWebhook(
                form.webhookId,
                secret,
                row.payload,
            );
            await this.registrationOutboxRepository.markSent(row.id);
        } catch (error) {
            const responseStatus =
                error instanceof McidResponseException
                    ? error.responseStatus
                    : 500;
            // Never MCID's own message: it can echo submitted answers into logs and last_error.
            const message =
                error instanceof McidResponseException
                    ? `MCID responded with status ${responseStatus}`
                    : error instanceof Error
                      ? error.name
                      : 'Unknown error';

            if (responseStatus === 410) {
                this.logger.error(
                    `MCID webhook for form ${form.id} answered 410 Gone; marking webhook inactive for HR`,
                );
                await Promise.all([
                    this.formDomain.markWebhookGone(form.id),
                    this.registrationOutboxRepository.markFailed(
                        row.id,
                        'MCID webhook 410 Gone',
                        new Date(Date.now() + OutboxWebhookWaitMs),
                    ),
                ]);
                return;
            }

            // The claim (or the insert) already counted this attempt.
            const attempts = row.attempts;
            const baseDelay = Math.min(
                3600,
                Math.pow(2, Math.min(attempts, 10)) * 5,
            );
            const jitter = randomInt(0, 5);
            const nextAttemptAt = new Date(
                Date.now() + (baseDelay + jitter) * 1000,
            );

            this.logger.warn(
                `Outbox send failed for row ${row.id} (attempt ${attempts}): ${message}`,
            );

            await this.registrationOutboxRepository.markFailed(
                row.id,
                message,
                nextAttemptAt,
            );
        }
    }
}
