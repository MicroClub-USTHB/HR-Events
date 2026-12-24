import { randomInt, randomUUID } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import { DatabaseService } from '@common/database/services/database.service';
import { McidResponseException } from '@common/mcid/exceptions/mcid.response.exception';
import { McidWebhookService } from '@common/mcid/services/mcid.webhook.service';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import { SecretService } from '@common/secret/services/secret.service';
import {
    FormClientRefFieldKey,
    FormReservedDiscordFieldKey,
} from '@modules/form/constants/form.constant';
import { FormDomain } from '@modules/form/domains/form.domain';
import { EnumFormFieldType } from '@modules/form/enums/form.field-type.enum';
import { EnumFormPurpose } from '@modules/form/enums/form.purpose.enum';
import type { IFormWithFields } from '@modules/form/interfaces/form.interface';
import { PersonMismatchSource } from '@modules/person/constants/person.constant';
import { PersonDomain } from '@modules/person/domains/person.domain';
import { PersonMemberRequiredException } from '@modules/person/exceptions/person.member-required.exception';
import { OutboxWebhookWaitMs } from '@modules/submission/constants/submission.constant';
import type { SubmissionCreateRequestDto } from '@modules/submission/dtos/request/submission.create.request.dto';
import type { SubmissionStaffListRequestDto } from '@modules/submission/dtos/request/submission.staff-list.request.dto';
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
    ISubmissionDetailAnswerResult,
    ISubmissionDetailResult,
    ISubmissionHistoryItemResult,
    ISubmissionListItemResult,
    ISubmissionPullResult,
} from '@modules/submission/interfaces/submission.interface';
import type { IRegistrationOutbox } from '@modules/submission/interfaces/submission.registration-outbox.interface';
import { RegistrationOutboxRepository } from '@modules/submission/repositories/submission.registration-outbox.repository';
import { SubmissionRepository } from '@modules/submission/repositories/submission.repository';
import { SubmissionCsvUtil } from '@modules/submission/utils/submission.csv.util';
import { SubmissionValidatorUtil } from '@modules/submission/utils/submission.validator.util';
import { TeamDomain } from '@modules/team/domains/team.domain';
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
        private readonly teamDomain: TeamDomain,
        private readonly submissionValidatorUtil: SubmissionValidatorUtil,
        private readonly submissionCsvUtil: SubmissionCsvUtil,
        private readonly secretService: SecretService,
        private readonly mcidWebhookService: McidWebhookService,
        private readonly databaseService: DatabaseService,
        private readonly paginationService: PaginationService,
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

    /**
     * The team field's answer puts the participant in that team of the event, created when it does not
     * exist yet. The latest pulled submission wins. A failure leaves the team to HR and never blocks intake.
     */
    /**
     * Makes the team a registration names exist the moment it is submitted, so a teammate who types its name joins it,
     * not a second team. The form's team list shows it only once HR approves it (#153). The person still joins it when
     * their submission is pulled, and the same matching picks the same team. Best effort: a failure here never refuses
     * the registration.
     */
    private async prepareTeamFromAnswers(
        form: IFormWithFields,
        answers: Record<string, unknown>,
    ): Promise<void> {
        const teamField = form.fields.find(
            f => f.type === EnumFormFieldType.team,
        );
        const teamName = teamField
            ? this.extractString(answers[teamField.key])
            : null;
        if (!teamName) {
            return;
        }
        try {
            await this.teamDomain.resolveByName(form.eventId, teamName);
        } catch (error) {
            this.logger.warn(
                `The team of a new registration could not be prepared: ${error instanceof Error ? error.name : 'Unknown error'}`,
            );
        }
    }

    private async joinTeamFromAnswer(
        form: IFormWithFields,
        eventPersonId: string,
        payload: Record<string, unknown>,
    ): Promise<void> {
        const teamField = form.fields.find(
            f => f.type === EnumFormFieldType.team,
        );
        const teamName = teamField
            ? this.extractString(payload[teamField.key])
            : null;
        if (!teamName) {
            return;
        }

        try {
            const { team, typedName } = await this.teamDomain.resolveByName(
                form.eventId,
                teamName,
            );
            if (!team) {
                this.logger.warn(
                    `Event person ${eventPersonId} named an archived team: left without a team`,
                );
                return;
            }
            await this.personDomain.assignTeam(
                eventPersonId,
                { teamId: team.id },
                { typedName },
            );
        } catch (error) {
            this.logger.warn(
                `Event person ${eventPersonId} could not join a team: ${error instanceof Error ? error.name : 'Unknown error'}`,
            );
        }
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

                // A typed Discord ID is only a claim: matched to a person with another email, it links nothing.
                const claimsAnotherPerson =
                    Boolean(matchedPerson.email) &&
                    matchedPerson.email !== email;
                const existingEventPerson =
                    await this.personDomain.findEventPersonByEventAndPerson(
                        form.eventId,
                        matchedPerson.id,
                    );

                if (claimsAnotherPerson) {
                    eventPersonId = null;
                    unlinkedReason =
                        'Discord ID belongs to a person registered with another email';
                    wasUnlinked = true;
                } else if (existingEventPerson) {
                    eventPersonId = existingEventPerson.id;
                    await this.submissionRepository.demotePreviousSubmissionsInTx(
                        tx,
                        form.id,
                        eventPersonId,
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

        if (eventPersonId && form.purpose === EnumFormPurpose.registration) {
            await this.joinTeamFromAnswer(form, eventPersonId, payload);
        }

        const submission = await this.submissionRepository.createInTx(tx, {
            formId: form.id,
            mcidSubmissionId,
            clientRef,
            receivedAt,
            submitterEmail: email,
            submitterDiscordId: discordId,
            eventPersonId,
            isCurrent: true,
            unlinkedReason,
        });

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
        await this.submissionRepository.createAnswersInTx(tx, answersToInsert);

        return { wasUnlinked };
    }

    async listSubmissions(
        params: IPaginationOffsetParams,
        query: SubmissionStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<ISubmissionListItemResult>> {
        const form = await this.formDomain.getOneById(query.formId);

        // ponytail: stage/team/name filters resolve to an IN list of event person ids,
        // fine at club scale; move to a person-domain subquery if events reach tens of thousands.
        let eventPersonIds: string[] | undefined;
        if (query.stageId || query.teamId) {
            eventPersonIds = await this.personDomain.findEventPersonIdsByFilter(
                {
                    eventId: form.eventId,
                    stageId: query.stageId,
                    teamId: query.teamId,
                },
            );
        }

        const searchEventPersonIds = query.search
            ? await this.personDomain.findEventPersonIdsByFilter({
                  eventId: form.eventId,
                  search: query.search,
              })
            : undefined;

        const paginated =
            await this.submissionRepository.findWithPaginationOffsetByStaff(
                params,
                {
                    formId: query.formId,
                    isCurrent: query.current,
                    linked: query.linked,
                    dateFrom: query.dateFrom,
                    dateTo: query.dateTo,
                    search: query.search,
                    searchEventPersonIds,
                    eventPersonIds,
                },
            );

        if (paginated.data.length === 0) {
            return this.paginationService.toResponse(
                [],
                paginated.total,
                params,
            );
        }

        const submissionIds = paginated.data.map(s => s.id);
        const answers =
            await this.submissionRepository.findAnswersBySubmissionIds(
                submissionIds,
            );
        const previewMap = new Map<string, Record<string, unknown>>();
        for (const answer of answers) {
            let row = previewMap.get(answer.submissionId);
            if (!row) {
                row = {};
                previewMap.set(answer.submissionId, row);
            }
            row[answer.fieldKey] = answer.value;
        }

        const eventPersonIdsOnPage = paginated.data
            .map(s => s.eventPersonId)
            .filter((id): id is string => Boolean(id));

        const eventPersonMap =
            await this.personDomain.findDetailsByIds(eventPersonIdsOnPage);

        const workflowIds = [
            ...new Set([...eventPersonMap.values()].map(ep => ep.workflowId)),
        ];
        const stages =
            await this.workflowDomain.findStagesByWorkflowIds(workflowIds);
        const stageMap = new Map(stages.map(s => [s.id, s.name]));

        const teamIds = [
            ...new Set(
                [...eventPersonMap.values()]
                    .map(ep => ep.teamId)
                    .filter((tid): tid is string => Boolean(tid)),
            ),
        ];
        const teamMap = await this.teamDomain.findByIds(teamIds);

        const items: ISubmissionListItemResult[] = paginated.data.map(
            submission => {
                const ep = submission.eventPersonId
                    ? eventPersonMap.get(submission.eventPersonId)
                    : null;
                const person = ep
                    ? {
                          id: ep.personId,
                          name: ep.name,
                          email: ep.email,
                          discordId: ep.discordId,
                      }
                    : null;
                const eventPerson = ep
                    ? {
                          id: ep.id,
                          stageName: stageMap.get(ep.stageId) ?? null,
                          teamName: ep.teamId
                              ? (teamMap.get(ep.teamId)?.name ?? null)
                              : null,
                      }
                    : null;

                return {
                    id: submission.id,
                    formId: submission.formId,
                    receivedAt: submission.receivedAt,
                    isCurrent: submission.isCurrent,
                    submitterEmail: submission.submitterEmail,
                    submitterDiscordId: submission.submitterDiscordId,
                    unlinkedReason: submission.unlinkedReason,
                    person,
                    eventPerson,
                    preview: previewMap.get(submission.id) ?? {},
                    createdAt: submission.createdAt,
                    updatedAt: submission.updatedAt,
                };
            },
        );

        return this.paginationService.toResponse(
            items,
            paginated.total,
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

    async getSubmissionDetail(id: string): Promise<ISubmissionDetailResult> {
        const submission = await this.submissionRepository.findOneById(id);
        if (!submission) {
            throw new SubmissionNotFoundException();
        }

        const form = await this.formDomain.getOneById(submission.formId);
        const fieldMap = new Map(form.fields.map(f => [f.key, f]));

        const answers =
            await this.submissionRepository.findAnswersBySubmissionId(
                submission.id,
            );
        const mappedAnswers: ISubmissionDetailAnswerResult[] = answers.map(
            a => {
                const field = fieldMap.get(a.fieldKey);
                return {
                    id: a.id,
                    fieldKey: a.fieldKey,
                    label: field?.label ?? a.fieldKey,
                    type: field?.type ?? 'short_text',
                    value: a.value,
                };
            },
        );

        let person: {
            id: string;
            name: string;
            email: string;
            discordId: string | null;
        } | null = null;
        let eventPerson: {
            id: string;
            stageId: string | null;
            stageName: string | null;
            teamId: string | null;
            teamName: string | null;
        } | null = null;

        if (submission.eventPersonId) {
            const ep = await this.personDomain.getOneDetailById(
                submission.eventPersonId,
            );
            person = {
                id: ep.personId,
                name: ep.name,
                email: ep.email,
                discordId: ep.discordId,
            };
            const stage = await this.workflowDomain.getStageById(ep.stageId);
            const team = ep.teamId
                ? await this.teamDomain.getOneById(ep.teamId)
                : null;
            eventPerson = {
                id: ep.id,
                stageId: ep.stageId,
                stageName: stage?.name ?? null,
                teamId: ep.teamId,
                teamName: team?.name ?? null,
            };
        }

        let historySubs: ISubmission[];
        if (submission.eventPersonId) {
            historySubs =
                await this.submissionRepository.findHistoryByEventPersonId(
                    submission.formId,
                    submission.eventPersonId,
                );
        } else if (submission.submitterEmail) {
            historySubs = await this.submissionRepository.findHistoryByEmail(
                submission.formId,
                submission.submitterEmail,
            );
        } else {
            historySubs = [submission];
        }

        const history: ISubmissionHistoryItemResult[] = historySubs.map(h => ({
            id: h.id,
            receivedAt: h.receivedAt,
            isCurrent: h.isCurrent,
            mcidSubmissionId: h.mcidSubmissionId,
        }));

        return {
            id: submission.id,
            formId: submission.formId,
            mcidSubmissionId: submission.mcidSubmissionId,
            clientRef: submission.clientRef,
            receivedAt: submission.receivedAt,
            ingestedAt: submission.ingestedAt,
            submitterEmail: submission.submitterEmail,
            submitterDiscordId: submission.submitterDiscordId,
            eventPersonId: submission.eventPersonId,
            isCurrent: submission.isCurrent,
            unlinkedReason: submission.unlinkedReason,
            person,
            eventPerson,
            answers: mappedAnswers,
            history,
            createdAt: submission.createdAt,
            updatedAt: submission.updatedAt,
        };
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

        await this.prepareTeamFromAnswers(form, answers);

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
    ): Promise<ISubmissionPullResult> {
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
                    lastPulledAt: lastPulled ?? new Date(),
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
                        await this.submissionRepository.tryAcquireAdvisoryLockInTx(
                            tx,
                            formId,
                        );
                    if (!locked) {
                        throw new SubmissionPullAlreadyRunningException();
                    }

                    for (const sub of pageResult.submissions) {
                        const existingByMcid =
                            await this.submissionRepository.findOneByMcidSubmissionIdInTx(
                                tx,
                                sub.id,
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
                            await this.submissionRepository.findOneByClientRefInTx(
                                tx,
                                clientRef,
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
                    await this.submissionRepository.upsertCursorInTx(
                        tx,
                        formId,
                        pageResult.nextCursor ?? currentCursor ?? '',
                        null,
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
                lastPulledAt,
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
    ): Promise<ISubmissionPullResult> {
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
                    await this.submissionRepository.tryAcquireAdvisoryLockInTx(
                        tx,
                        formId,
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
                        await this.submissionRepository.findOneByMcidSubmissionIdInTx(
                            tx,
                            mcidSubId,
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
                        await this.submissionRepository.findOneByClientRefInTx(
                            tx,
                            clientRef,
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
                    await this.submissionRepository.findCursorByFormIdInTx(
                        tx,
                        formId,
                    );
                await this.submissionRepository.upsertCursorInTx(
                    tx,
                    formId,
                    cursorRow?.cursor ?? '',
                    null,
                );
            });

            return {
                formId,
                newSubmissions,
                skipped,
                unlinked,
                lastPulledAt: now,
            };
        } finally {
            this.activePulls.delete(formId);
        }
    }
}
