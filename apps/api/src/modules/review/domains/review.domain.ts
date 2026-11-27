import { Injectable, Logger } from '@nestjs/common';
import type { DecisionOutcome, DecisionSource } from '@hr-event/contracts';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { AppUnknownException } from '@app/exceptions/app.unknown.exception';
import { DatabaseService } from '@common/database/services/database.service';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import { CheckinDomain } from '@modules/checkin/domains/checkin.domain';
import { EventDomain } from '@modules/event/domains/event.domain';
import { EventArchivedException } from '@modules/event/exceptions/event.archived.exception';
import type { ReviewAddDirectlyRequestDto } from '@modules/review/dtos/request/review.add-directly.request.dto';
import type { ReviewDecideBulkRequestDto } from '@modules/review/dtos/request/review.decide-bulk.request.dto';
import type { ReviewDecideRequestDto } from '@modules/review/dtos/request/review.decide.request.dto';
import type { ReviewReopenRequestDto } from '@modules/review/dtos/request/review.reopen.request.dto';
import { ReviewAmbiguousTargetException } from '@modules/review/exceptions/review.ambiguous-target.exception';
import { ReviewReasonRequiredException } from '@modules/review/exceptions/review.reason-required.exception';
import type {
    IReviewBulkItemOutcome,
    IReviewDecision,
    IReviewDecisionResolved,
    IReviewReopenOutcome,
} from '@modules/review/interfaces/review.interface';
import type { IReviewListOptions } from '@modules/review/interfaces/review.repository.interface';
import { ReviewRepository } from '@modules/review/repositories/review.repository';
import { PersonDomain } from '@modules/person/domains/person.domain';
import { EventPersonAlreadyExistsException } from '@modules/person/exceptions/person.event-person.already-exists.exception';
import { EventPersonNotFoundException } from '@modules/person/exceptions/person.event-person.not-found.exception';
import { SubmissionDomain } from '@modules/submission/domains/submission.domain';
import { WorkflowDomain } from '@modules/workflow/domains/workflow.domain';
import { EnumWorkflowStageKind } from '@modules/workflow/enums/workflow.stage-kind.enum';
import { WorkflowInvalidTransitionException } from '@modules/workflow/exceptions/workflow.invalid-transition.exception';
import { WorkflowNotFoundException } from '@modules/workflow/exceptions/workflow.not-found.exception';
import { WorkflowStageNotFoundException } from '@modules/workflow/exceptions/workflow.stage-not-found.exception';
import type { IWorkflowStage } from '@modules/workflow/interfaces/workflow.stage.interface';

@Injectable()
export class ReviewDomain {
    private readonly logger = new Logger(ReviewDomain.name);

    constructor(
        private readonly reviewRepository: ReviewRepository,
        private readonly databaseService: DatabaseService,
        private readonly personDomain: PersonDomain,
        private readonly workflowDomain: WorkflowDomain,
        private readonly checkinDomain: CheckinDomain,
        private readonly submissionDomain: SubmissionDomain,
        private readonly eventDomain: EventDomain,
    ) {}

    /** One of the two keys, resolved through the submission when given. */
    private async resolveEventPersonId(
        dto: ReviewDecideRequestDto,
    ): Promise<string> {
        if (dto.submissionId) {
            const submission = await this.submissionDomain.getOneById(
                dto.submissionId,
            );
            if (!submission.eventPersonId) {
                throw new EventPersonNotFoundException();
            }

            return submission.eventPersonId;
        }
        if (dto.eventPersonId) {
            return dto.eventPersonId;
        }
        throw new EventPersonNotFoundException();
    }

    private async recordDecision(params: {
        eventPersonId: string;
        submissionId: string | null;
        outcome: DecisionOutcome;
        reason: string | null;
        targetStageId: string | null;
        actor: string;
        source: DecisionSource;
    }): Promise<IReviewDecisionResolved> {
        const eventPerson = await this.personDomain.getEventPersonById(
            params.eventPersonId,
        );
        const event = await this.eventDomain.getOneById(eventPerson.eventId);
        if (event.archivedAt) {
            throw new EventArchivedException();
        }
        if (params.outcome === 'rejected' && !params.reason) {
            throw new ReviewReasonRequiredException();
        }

        // Resolved before the transaction: a bad or ambiguous target fails
        // without writing the decision row.
        const targetStage = await this.resolveTargetStage(
            eventPerson.workflowId,
            params.outcome,
            params.targetStageId,
        );

        return this.databaseService.withTransaction(async tx => {
            const decision = await this.reviewRepository.createInTx(tx, {
                eventId: eventPerson.eventId,
                eventPersonId: params.eventPersonId,
                submissionId: params.submissionId,
                outcome: params.outcome,
                reason: params.reason,
                source: params.source,
                decidedBy: params.actor,
                decidedAt: new Date(),
            });

            const transition =
                await this.workflowDomain.moveEventPersonToKindInTx({
                    tx,
                    eventPersonId: params.eventPersonId,
                    kind: params.outcome as EnumWorkflowStageKind,
                    actor: params.actor,
                    reason: params.reason ?? undefined,
                    isReviewDecision: true,
                    // Undefined lets the move pick the stage of the kind and
                    // fail inside the transaction when there is none.
                    targetStageId: targetStage?.id,
                });
            if (params.outcome === 'accepted') {
                await this.checkinDomain.issueInTx(tx, params.eventPersonId);
            } else {
                // Leaving accepted drops the QR token; a later acceptance
                // issues a fresh one.
                await this.checkinDomain.revokeInTx(tx, params.eventPersonId);
            }

            return { ...decision, stageId: transition.toStageId };
        });
    }

    /**
     * The stage the decision moves to: the one asked for, the only stage of
     * the kind, or none when the workflow has no stage of that kind (the move
     * then fails and the transaction rolls back).
     */
    private async resolveTargetStage(
        workflowId: string,
        outcome: DecisionOutcome,
        targetStageId: string | null,
    ): Promise<IWorkflowStage | undefined> {
        const workflow = await this.workflowDomain.getOneById(workflowId);
        const kind = outcome as EnumWorkflowStageKind;
        if (targetStageId) {
            const stage = workflow.stages.find(s => s.id === targetStageId);
            if (!stage) {
                throw new WorkflowStageNotFoundException();
            }
            if (stage.kind !== kind) {
                throw new WorkflowInvalidTransitionException(
                    `Target stage does not match requested kind ${kind}`,
                );
            }
            return stage;
        }

        const kindStages = workflow.stages.filter(s => s.kind === kind);
        if (kindStages.length > 1) {
            throw new ReviewAmbiguousTargetException();
        }
        return kindStages[0];
    }

    private async reopenOne(
        eventPersonId: string,
        reason: string | null,
        actor: string,
    ): Promise<string> {
        const eventPerson =
            await this.personDomain.getEventPersonById(eventPersonId);
        const event = await this.eventDomain.getOneById(eventPerson.eventId);
        if (event.archivedAt) {
            throw new EventArchivedException();
        }
        const workflow = await this.workflowDomain.getOneById(
            eventPerson.workflowId,
        );
        const target =
            workflow.stages.find(
                s => s.kind === EnumWorkflowStageKind.review,
            ) ??
            workflow.stages.find(s => s.kind === EnumWorkflowStageKind.intake);
        if (!target) {
            throw new WorkflowInvalidTransitionException(
                'The workflow has no review or intake stage to return to',
            );
        }

        return this.databaseService.withTransaction(async tx => {
            const transition =
                await this.workflowDomain.moveEventPersonToKindInTx({
                    tx,
                    eventPersonId,
                    kind: target.kind,
                    actor,
                    reason: reason ?? undefined,
                    isReviewDecision: false,
                    targetStageId: target.id,
                });
            await this.checkinDomain.revokeInTx(tx, eventPersonId);

            return transition.toStageId;
        });
    }

    async getListOffsetByStaff(
        params: IPaginationOffsetParams,
        options: IReviewListOptions,
    ): Promise<IResponsePaginationReturn<IReviewDecision>> {
        return this.reviewRepository.findWithPaginationOffsetByStaff(
            params,
            options,
        );
    }

    /** Records one decision and moves the event person atomically. */
    async decide(
        dto: ReviewDecideRequestDto,
        actor: string,
    ): Promise<IReviewDecisionResolved> {
        const eventPersonId = await this.resolveEventPersonId(dto);

        return this.recordDecision({
            eventPersonId,
            submissionId: dto.submissionId ?? null,
            outcome: dto.outcome,
            reason: dto.reason ?? null,
            targetStageId: dto.targetStageId ?? null,
            actor,
            source: 'review',
        });
    }

    /**
     * Decides each item in turn, one transaction per item: a failed item
     * rolls back alone, is reported in its result (unexpected errors as
     * `unknown`) and the remaining items still run.
     */
    async decideBulk(
        dto: ReviewDecideBulkRequestDto,
        actor: string,
    ): Promise<IReviewBulkItemOutcome[]> {
        const outcomes: IReviewBulkItemOutcome[] = [];
        for (const [index, item] of dto.items.entries()) {
            try {
                const decision = await this.decide(item, actor);
                outcomes.push({ ok: true, decision });
            } catch (error) {
                if (error instanceof AppBaseException) {
                    outcomes.push({ ok: false, error });
                    continue;
                }
                // The item's transaction rolled back; report it as unknown
                // (no raw detail on the wire) and keep going, so the caller
                // always learns which items were committed.
                // Error class only: driver messages can carry personal data.
                this.logger.error(
                    `bulk review item ${index} failed unexpectedly (${error instanceof Error ? error.name : typeof error})`,
                );
                outcomes.push({
                    ok: false,
                    error: new AppUnknownException(error),
                });
            }
        }

        return outcomes;
    }

    /**
     * Sends each person back to review (the workflow's review stage, else its
     * intake stage), one transaction per item like `decideBulk`. The decision
     * history is kept; the move is recorded as a stage transition with the
     * actor and the reason, and a QR token from an acceptance is revoked.
     */
    async reopenBulk(
        dto: ReviewReopenRequestDto,
        actor: string,
    ): Promise<IReviewReopenOutcome[]> {
        const outcomes: IReviewReopenOutcome[] = [];
        for (const [index, item] of dto.items.entries()) {
            try {
                const stageId = await this.reopenOne(
                    item.eventPersonId,
                    item.reason ?? null,
                    actor,
                );
                outcomes.push({
                    ok: true,
                    eventPersonId: item.eventPersonId,
                    stageId,
                });
            } catch (error) {
                if (error instanceof AppBaseException) {
                    outcomes.push({ ok: false, error });
                    continue;
                }
                // Error class only: driver messages can carry personal data.
                this.logger.error(
                    `bulk reopen item ${index} failed unexpectedly (${error instanceof Error ? error.name : typeof error})`,
                );
                outcomes.push({
                    ok: false,
                    error: new AppUnknownException(error),
                });
            }
        }

        return outcomes;
    }

    /**
     * Puts a person on a workflow without a form: matches or creates the
     * person, creates the event person at intake, then records an accepted
     * decision (that last step in one transaction).
     */
    async addDirectly(
        dto: ReviewAddDirectlyRequestDto,
        actor: string,
    ): Promise<IReviewDecisionResolved> {
        const event = await this.eventDomain.getOneById(dto.eventId);
        if (event.archivedAt) {
            throw new EventArchivedException();
        }

        // Only the event's own workflows: a default (template) workflow is
        // copied into an event, never used directly.
        const workflow = await this.workflowDomain.getOneById(dto.workflowId);
        if (workflow.eventId !== dto.eventId) {
            throw new WorkflowNotFoundException();
        }
        const intakeStage = await this.workflowDomain.getIntakeStage(
            dto.workflowId,
        );
        // Checked before anything is written, so a workflow without a single
        // accepted stage never leaves a person stranded at intake.
        const acceptedStage = await this.resolveTargetStage(
            dto.workflowId,
            'accepted',
            null,
        );
        if (!acceptedStage) {
            throw new WorkflowInvalidTransitionException(
                `No stage of kind ${EnumWorkflowStageKind.accepted} found in workflow`,
            );
        }

        const person = await this.personDomain.matchOrCreatePerson({
            name: dto.name,
            email: dto.email,
            discordId: dto.discordId ?? null,
            organization: dto.organization ?? null,
            eventId: dto.eventId,
            source: 'direct_add',
        });
        const existing =
            await this.personDomain.findEventPersonByEventAndPerson(
                dto.eventId,
                person.id,
            );
        if (existing) {
            throw new EventPersonAlreadyExistsException();
        }

        const eventPerson = await this.personDomain.createEventPerson({
            eventId: dto.eventId,
            personId: person.id,
            typeId: workflow.personTypeId,
            workflowId: dto.workflowId,
            stageId: intakeStage.id,
            teamId: dto.teamId ?? undefined,
            addedBy: actor,
        });

        return this.recordDecision({
            eventPersonId: eventPerson.id,
            submissionId: null,
            outcome: 'accepted',
            reason: dto.reason ?? null,
            targetStageId: acceptedStage.id,
            actor,
            source: 'direct_add',
        });
    }
}
