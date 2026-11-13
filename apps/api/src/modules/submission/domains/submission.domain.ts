import { randomInt, randomUUID } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import { DatabaseService } from '@common/database/services/database.service';
import { McidResponseException } from '@common/mcid/exceptions/mcid.response.exception';
import { McidWebhookService } from '@common/mcid/services/mcid.webhook.service';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import { SecretService } from '@common/secret/services/secret.service';
import {
    FormClientRefFieldKey,
    FormReservedDiscordFieldKey,
} from '@modules/form/constants/form.constant';
import { FormDomain } from '@modules/form/domains/form.domain';
import { EnumFormPurpose } from '@modules/form/enums/form.purpose.enum';
import type { IFormWithFields } from '@modules/form/interfaces/form.interface';
import { PersonMismatchSource } from '@modules/person/constants/person.constant';
import { PersonDomain } from '@modules/person/domains/person.domain';
import { PersonMemberRequiredException } from '@modules/person/exceptions/person.member-required.exception';
import { OutboxWebhookWaitMs } from '@modules/submission/constants/submission.constant';
import type { SubmissionCreateRequestDto } from '@modules/submission/dtos/request/submission.create.request.dto';
import type { SubmissionPullResponseDto } from '@modules/submission/dtos/submission.pull-response.dto';
import type { SubmissionStatusDto } from '@modules/submission/dtos/submission.status.dto';
import type { SubmitAnswersResponseDto } from '@modules/submission/dtos/submission.submit-response.dto';
import { SubmissionFormNotLinkedException } from '@modules/submission/exceptions/submission.form-not-linked.exception';
import { SubmissionImportCsvInvalidException } from '@modules/submission/exceptions/submission.import-csv-invalid.exception';
import { SubmissionNotFoundException } from '@modules/submission/exceptions/submission.not-found.exception';
import { SubmissionPullAlreadyRunningException } from '@modules/submission/exceptions/submission.pull-already-running.exception';
import { SubmissionValidationException } from '@modules/submission/exceptions/submission.validation.exception';
import type {
    IAnswerInsert,
    ISubmission,
} from '@modules/submission/interfaces/submission.interface';
import type { IRegistrationOutbox } from '@modules/submission/interfaces/submission.registration-outbox.interface';
import { RegistrationOutboxRepository } from '@modules/submission/repositories/submission.registration-outbox.repository';
import { SubmissionRepository } from '@modules/submission/repositories/submission.repository';
import { SubmissionCsvUtil } from '@modules/submission/utils/submission.csv.util';
import { SubmissionValidatorUtil } from '@modules/submission/utils/submission.validator.util';
import { WorkflowDomain } from '@modules/workflow/domains/workflow.domain';

@Injectable()
export class SubmissionDomain {
    private readonly logger = new Logger(SubmissionDomain.name);
    private readonly activePulls = new Set<string>();

    constructor(
        private readonly submissionRepository: SubmissionRepository,
        private readonly registrationOutboxRepository: RegistrationOutboxRepository,
        private readonly formDomain: FormDomain,
        private readonly personDomain: PersonDomain,
        private readonly workflowDomain: WorkflowDomain,
        private readonly submissionValidatorUtil: SubmissionValidatorUtil,
        private readonly submissionCsvUtil: SubmissionCsvUtil,
        private readonly secretService: SecretService,
        private readonly mcidWebhookService: McidWebhookService,
        private readonly databaseService: DatabaseService,
    ) {}

    private extractString(value: unknown): string | null {
        if (typeof value === 'string' && value.trim() !== '') {
            return value.trim();
        }
        if (typeof value === 'number') {
            return String(value);
        }
        return null;
    }

    private async ingestRecord(
        form: IFormWithFields,
        mcidSubmissionId: string,
        clientRef: string,
        receivedAtVal: unknown,
        payload: Record<string, unknown>,
        tx: IDatabaseTransactionClient,
    ): Promise<{ wasUnlinked: boolean }> {
        const parsedReceivedAt =
            typeof receivedAtVal === 'string' || receivedAtVal instanceof Date
                ? new Date(receivedAtVal)
                : null;
        // An unreadable MCID date must not block the page: fall back to now.
        const receivedAt =
            parsedReceivedAt && !Number.isNaN(parsedReceivedAt.getTime())
                ? parsedReceivedAt
                : new Date();

        const discordId = this.extractString(
            payload[FormReservedDiscordFieldKey] ??
                payload['discord_id'] ??
                payload['discord'],
        );

        const emailRaw = this.extractString(
            payload['email'] ?? payload['mail'],
        );
        const email = emailRaw ? emailRaw.toLowerCase() : null;

        const nameRaw = this.extractString(
            payload['name'] ??
                payload['fullName'] ??
                payload['full_name'] ??
                payload['nom'],
        );
        const name = nameRaw ?? (email ? email.split('@')[0] : 'Anonymous');

        const organization = this.extractString(
            payload['organization'] ?? payload['company'] ?? payload['org'],
        );

        let eventPersonId: string | null = null;
        let unlinkedReason: string | null = null;
        let wasUnlinked = false;

        if (form.purpose === EnumFormPurpose.registration) {
            if (!email) {
                eventPersonId = null;
                unlinkedReason =
                    'Registration submission missing required email';
                wasUnlinked = true;
            } else {
                const matchedPerson =
                    await this.personDomain.matchOrCreatePerson({
                        name,
                        email,
                        discordId,
                        organization,
                        eventId: form.eventId,
                        source: PersonMismatchSource.submission,
                    });

                const existingEventPerson =
                    await this.personDomain.findEventPersonByEventAndPerson(
                        form.eventId,
                        matchedPerson.id,
                    );

                if (existingEventPerson) {
                    eventPersonId = existingEventPerson.id;
                    await this.submissionRepository.demotePreviousSubmissions(
                        form.id,
                        eventPersonId,
                        tx,
                    );
                } else if (form.workflowId) {
                    const [intakeStage, workflow] = await Promise.all([
                        this.workflowDomain.getIntakeStage(form.workflowId),
                        this.workflowDomain.getOneById(form.workflowId),
                    ]);

                    try {
                        const newEventPerson =
                            await this.personDomain.createEventPerson({
                                eventId: form.eventId,
                                personId: matchedPerson.id,
                                typeId: workflow.personTypeId,
                                workflowId: form.workflowId,
                                stageId: intakeStage.id,
                            });
                        eventPersonId = newEventPerson.id;
                    } catch (error) {
                        if (error instanceof PersonMemberRequiredException) {
                            eventPersonId = null;
                            unlinkedReason =
                                'Staff applicant is not a club member';
                            wasUnlinked = true;
                        } else {
                            throw error;
                        }
                    }
                }
            }
        } else {
            const submitter = { discordId, email };
            const existingEventPerson = await this.personDomain.findBySubmitter(
                form.eventId,
                submitter,
            );

            if (existingEventPerson) {
                eventPersonId = existingEventPerson.id;
                unlinkedReason = null;
                wasUnlinked = false;
            } else {
                eventPersonId = null;
                unlinkedReason = 'No matching participant found in event';
                wasUnlinked = true;
            }
        }

        const submission = await this.submissionRepository.create(
            {
                formId: form.id,
                mcidSubmissionId,
                clientRef,
                receivedAt,
                submitterEmail: email,
                submitterDiscordId: discordId,
                eventPersonId,
                isCurrent: true,
                unlinkedReason,
            },
            tx,
        );

        const answersToInsert: IAnswerInsert[] = [];
        for (const [key, value] of Object.entries(payload)) {
            if (
                key === FormClientRefFieldKey ||
                key === 'client_ref' ||
                key === 'id' ||
                key === 'submission_id' ||
                key === 'mcid_submission_id' ||
                key === 'mcid_id' ||
                key === 'received_at' ||
                key === 'created_at' ||
                key === 'timestamp'
            ) {
                continue;
            }
            answersToInsert.push({
                submissionId: submission.id,
                fieldKey: key,
                value: value !== undefined ? value : null,
            });
        }
        await this.submissionRepository.createAnswers(answersToInsert, tx);

        return { wasUnlinked };
    }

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

        const [waitingCount, outboxLastError, pullLastError, lastPulledAt] =
            await Promise.all([
                this.registrationOutboxRepository.countPendingByFormId(formId),
                this.registrationOutboxRepository.findLastErrorByFormId(formId),
                this.submissionRepository.findLastErrorByFormId(formId),
                this.submissionRepository.findLastPulledAtByFormId(formId),
            ]);

        return {
            formId,
            waitingCount,
            lastError: pullLastError ?? outboxLastError,
            webhookInactive: form.webhookGoneAt !== null,
            lastPulledAt: lastPulledAt ? lastPulledAt.toISOString() : null,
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
            await this.sendOutboxRow(row).catch((error: unknown) => {
                this.logger.error(
                    `Outbox row ${row.id} could not be sent: ${error instanceof Error ? error.name : 'Unknown error'}`,
                );
            });
        }
    }

    /**
     * Transmits a single outbox row to MCID with fresh HMAC signature.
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

    /**
     * Pulls new submissions from MCID for a form, advances the cursor, and ingests each submission.
     */
    async pullSubmissions(
        formId: string,
        isScheduled = false,
    ): Promise<SubmissionPullResponseDto> {
        if (this.activePulls.has(formId)) {
            if (isScheduled) {
                const lastPulled =
                    await this.submissionRepository.findLastPulledAtByFormId(
                        formId,
                    );
                return {
                    formId,
                    newSubmissions: 0,
                    skipped: 0,
                    unlinked: 0,
                    lastPulledAt: (lastPulled ?? new Date()).toISOString(),
                };
            }
            throw new SubmissionPullAlreadyRunningException();
        }

        this.activePulls.add(formId);

        try {
            const form = await this.formDomain.getOneById(formId);
            if (!form.webhookId) {
                throw new SubmissionFormNotLinkedException();
            }

            const cursorRow =
                await this.submissionRepository.findCursorByFormId(formId);
            let currentCursor: string | undefined =
                cursorRow?.cursor || undefined;

            let newSubmissions = 0;
            let skipped = 0;
            let unlinked = 0;
            let lastPulledAt = cursorRow?.lastPulledAt ?? new Date();

            while (true) {
                let pageResult;
                try {
                    pageResult = await this.mcidWebhookService.listSubmissions(
                        form.webhookId,
                        { cursor: currentCursor },
                    );
                } catch (error) {
                    if (
                        error instanceof McidResponseException &&
                        error.responseStatus === 410
                    ) {
                        this.logger.error(
                            `MCID webhook for form ${formId} answered 410 Gone on pull; marking gone`,
                        );
                        await Promise.all([
                            this.formDomain.markWebhookGone(formId),
                            this.submissionRepository.upsertCursor(
                                formId,
                                currentCursor ?? '',
                                'MCID webhook 410 Gone',
                            ),
                        ]);
                    } else {
                        const message =
                            error instanceof McidResponseException
                                ? `MCID responded with status ${error.responseStatus}`
                                : error instanceof Error
                                  ? error.name
                                  : 'MCID error';
                        await this.submissionRepository
                            .upsertCursor(formId, currentCursor ?? '', message)
                            .catch(() => {});
                    }
                    throw error;
                }

                if (
                    !pageResult.submissions ||
                    pageResult.submissions.length === 0
                ) {
                    await this.submissionRepository.upsertCursor(
                        formId,
                        currentCursor ?? '',
                        null,
                    );
                    lastPulledAt = new Date();
                    break;
                }

                await this.databaseService.withTransaction(async tx => {
                    const locked =
                        await this.submissionRepository.tryAcquireAdvisoryLock(
                            formId,
                            tx,
                        );
                    if (!locked) {
                        throw new SubmissionPullAlreadyRunningException();
                    }

                    for (const sub of pageResult.submissions) {
                        const existingByMcid =
                            await this.submissionRepository.findOneByMcidSubmissionId(
                                sub.id,
                                tx,
                            );
                        if (existingByMcid) {
                            skipped++;
                            continue;
                        }

                        const clientRef =
                            (sub.payload[FormClientRefFieldKey] as string) ||
                            (sub.payload['client_ref'] as string) ||
                            'gen_' + sub.id;
                        const existingByClientRef =
                            await this.submissionRepository.findOneByClientRef(
                                clientRef,
                                tx,
                            );
                        if (existingByClientRef) {
                            skipped++;
                            continue;
                        }

                        const { wasUnlinked } = await this.ingestRecord(
                            form,
                            sub.id,
                            clientRef,
                            sub.receivedAt,
                            sub.payload,
                            tx,
                        );

                        if (wasUnlinked) {
                            unlinked++;
                        } else {
                            newSubmissions++;
                        }
                    }

                    // The cursor is opaque (MCID M1): never build one from an id. Without a
                    // next cursor the last page is read again and its rows are skipped.
                    await this.submissionRepository.upsertCursor(
                        formId,
                        pageResult.nextCursor ?? currentCursor ?? '',
                        null,
                        tx,
                    );
                });

                lastPulledAt = new Date();

                if (
                    !pageResult.nextCursor ||
                    pageResult.nextCursor === currentCursor
                ) {
                    break;
                }
                currentCursor = pageResult.nextCursor;
            }

            return {
                formId,
                newSubmissions,
                skipped,
                unlinked,
                lastPulledAt: lastPulledAt.toISOString(),
            };
        } finally {
            this.activePulls.delete(formId);
        }
    }

    /**
     * Imports submissions from a CSV text file through the ingestion pipeline.
     */
    async importCsv(
        formId: string,
        fileBufferOrText?: Buffer | string,
        csvBody?: string,
    ): Promise<SubmissionPullResponseDto> {
        if (this.activePulls.has(formId)) {
            throw new SubmissionPullAlreadyRunningException();
        }

        let csvText = '';
        if (typeof fileBufferOrText === 'string') {
            csvText = fileBufferOrText;
        } else if (fileBufferOrText instanceof Buffer) {
            csvText = fileBufferOrText.toString('utf8');
        } else if (csvBody) {
            csvText = csvBody;
        } else {
            throw new SubmissionImportCsvInvalidException(
                'No CSV file or body provided',
            );
        }

        this.activePulls.add(formId);

        try {
            const form = await this.formDomain.getOneById(formId);
            if (!form.webhookId) {
                throw new SubmissionFormNotLinkedException();
            }

            const parseResult = this.submissionCsvUtil.parse(csvText);
            if (parseResult.error) {
                throw new SubmissionImportCsvInvalidException(
                    parseResult.error,
                );
            }

            let newSubmissions = 0;
            let skipped = 0;
            let unlinked = 0;
            const now = new Date();

            await this.databaseService.withTransaction(async tx => {
                const locked =
                    await this.submissionRepository.tryAcquireAdvisoryLock(
                        formId,
                        tx,
                    );
                if (!locked) {
                    throw new SubmissionPullAlreadyRunningException();
                }

                for (const [index, row] of parseResult.rows.entries()) {
                    // Line number in the file: the header is line 1.
                    const line = index + 2;
                    // The MCID id is what makes a re-import skip rows already stored.
                    const mcidSubId =
                        row['id'] ||
                        row['submission_id'] ||
                        row['mcid_submission_id'] ||
                        row['mcid_id'];
                    if (!mcidSubId) {
                        throw new SubmissionImportCsvInvalidException(
                            `row ${line} has no submission id`,
                        );
                    }

                    const existingByMcid =
                        await this.submissionRepository.findOneByMcidSubmissionId(
                            mcidSubId,
                            tx,
                        );
                    if (existingByMcid) {
                        skipped++;
                        continue;
                    }

                    const clientRef =
                        row['client_ref'] ||
                        row[FormClientRefFieldKey] ||
                        'csv_ref_' + randomUUID();

                    const existingByClientRef =
                        await this.submissionRepository.findOneByClientRef(
                            clientRef,
                            tx,
                        );
                    if (existingByClientRef) {
                        skipped++;
                        continue;
                    }

                    const receivedAt =
                        row['received_at'] ||
                        row['created_at'] ||
                        row['timestamp'];
                    if (receivedAt && Number.isNaN(Date.parse(receivedAt))) {
                        throw new SubmissionImportCsvInvalidException(
                            `row ${line} has an invalid date`,
                        );
                    }

                    const { wasUnlinked } = await this.ingestRecord(
                        form,
                        mcidSubId,
                        clientRef,
                        receivedAt,
                        row,
                        tx,
                    );

                    if (wasUnlinked) {
                        unlinked++;
                    } else {
                        newSubmissions++;
                    }
                }

                // Keep the MCID pull cursor: a CSV import only records the pull time.
                const cursorRow =
                    await this.submissionRepository.findCursorByFormId(
                        formId,
                        tx,
                    );
                await this.submissionRepository.upsertCursor(
                    formId,
                    cursorRow?.cursor ?? '',
                    null,
                    tx,
                );
            });

            return {
                formId,
                newSubmissions,
                skipped,
                unlinked,
                lastPulledAt: now.toISOString(),
            };
        } finally {
            this.activePulls.delete(formId);
        }
    }
}
