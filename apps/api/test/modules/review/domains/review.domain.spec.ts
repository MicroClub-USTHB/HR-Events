import { AppUnknownException } from '@app/exceptions/app.unknown.exception';
import type { DatabaseService } from '@common/database/services/database.service';
import type { CheckinDomain } from '@modules/checkin/domains/checkin.domain';
import type { EventDomain } from '@modules/event/domains/event.domain';
import { EventArchivedException } from '@modules/event/exceptions/event.archived.exception';
import type { PersonDomain } from '@modules/person/domains/person.domain';
import { EventPersonAlreadyExistsException } from '@modules/person/exceptions/person.event-person.already-exists.exception';
import { EventPersonNotFoundException } from '@modules/person/exceptions/person.event-person.not-found.exception';
import type { IEventPerson } from '@modules/person/interfaces/person.event-person.interface';
import { ReviewDomain } from '@modules/review/domains/review.domain';
import type { ReviewAddDirectlyRequestDto } from '@modules/review/dtos/request/review.add-directly.request.dto';
import type { ReviewDecideRequestDto } from '@modules/review/dtos/request/review.decide.request.dto';
import { ReviewAmbiguousTargetException } from '@modules/review/exceptions/review.ambiguous-target.exception';
import { ReviewReasonRequiredException } from '@modules/review/exceptions/review.reason-required.exception';
import type { IReviewDecision } from '@modules/review/interfaces/review.interface';
import type { ReviewRepository } from '@modules/review/repositories/review.repository';
import type { SubmissionDomain } from '@modules/submission/domains/submission.domain';
import type { WorkflowDomain } from '@modules/workflow/domains/workflow.domain';
import { EnumWorkflowStageKind } from '@modules/workflow/enums/workflow.stage-kind.enum';
import { WorkflowInvalidTransitionException } from '@modules/workflow/exceptions/workflow.invalid-transition.exception';
import { WorkflowNotFoundException } from '@modules/workflow/exceptions/workflow.not-found.exception';
import { WorkflowStageNotFoundException } from '@modules/workflow/exceptions/workflow.stage-not-found.exception';

const eventId = '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11';
const eventPersonId = '1c1c9c7f-9f1f-4b64-9b54-3b6f4f3e0f22';
const workflowId = '2d2d0d8a-0a2a-4c75-8c65-4c7a5a4f1a33';
const submissionId = '3e3e1e9b-1b3b-4d86-1d76-5d8b6b5a2b44';
const personTypeId = '4f4f2f0c-2c4c-4e97-2e87-6e9c7c6b3c55';
const intakeStageId = '6b6b4b2e-4e4e-4f19-4g9a-8g1e9e8d5e77';
const acceptedStageId = '7c7c5c3f-5f5f-4g2a-5hab-9h2f0f9e6f88';
const waitlistedStageId = '8d8d6d40-6g6g-4h3b-6ibc-ai3g1g0f7g99';
const rejectedStageId = '9e9e7e41-7h7h-4i4c-7jcd-bj4h2h1g8haa';
const otherAcceptedStageId = 'afaf8f52-8i8i-4j5d-8kde-ck5i3i2g9ibb';
const actor = '412345678901234567';

const dates = {
    createdAt: new Date('2026-12-01T00:00:00Z'),
    updatedAt: new Date('2026-12-01T00:00:00Z'),
};

function buildStage(
    id: string,
    kind: EnumWorkflowStageKind,
    position: number,
): {
    id: string;
    workflowId: string;
    name: string;
    kind: EnumWorkflowStageKind;
    position: number;
    createdAt: Date;
    updatedAt: Date;
} {
    return {
        id,
        workflowId,
        name: kind,
        kind,
        position,
        ...dates,
    };
}

function buildEventPerson(overrides: Partial<IEventPerson> = {}): IEventPerson {
    return {
        id: eventPersonId,
        eventId,
        personId: 'a0a09a63-9j9j-4k6e-9lef-dl6j4j3hajcc',
        typeId: personTypeId,
        workflowId,
        stageId: intakeStageId,
        teamId: null,
        sourceSubmissionId: null,
        addedBy: null,
        ...dates,
        ...overrides,
    } as IEventPerson;
}

function buildDecision(
    overrides: Partial<IReviewDecision> = {},
): IReviewDecision {
    return {
        id: 'b1b1ab74-akak-4l7f-amfg-em7k5k4ibbdd',
        eventId,
        eventPersonId,
        submissionId: null,
        outcome: 'accepted',
        reason: null,
        source: 'review',
        decidedBy: actor,
        decidedAt: new Date('2026-12-02T00:00:00Z'),
        ...overrides,
    };
}

describe('ReviewDomain', () => {
    const reviewRepository = {
        findWithPaginationOffsetByStaff: vi.fn(),
        createInTx: vi.fn(),
    };
    const databaseService = {
        withTransaction: vi.fn(cb => cb({})),
    };
    const personDomain = {
        getEventPersonById: vi.fn(),
        matchOrCreatePerson: vi.fn(),
        findEventPersonByEventAndPerson: vi.fn(),
        createEventPerson: vi.fn(),
    };
    const workflowDomain = {
        getOneById: vi.fn(),
        getIntakeStage: vi.fn(),
        moveEventPersonToKindInTx: vi.fn(),
    };
    const checkinDomain = {
        issueInTx: vi.fn(),
        revokeInTx: vi.fn(),
    };
    const submissionDomain = {
        getOneById: vi.fn(),
    };
    const eventDomain = {
        getOneById: vi.fn(),
    };

    const domain = new ReviewDomain(
        reviewRepository as unknown as ReviewRepository,
        databaseService as unknown as DatabaseService,
        personDomain as unknown as PersonDomain,
        workflowDomain as unknown as WorkflowDomain,
        checkinDomain as unknown as CheckinDomain,
        submissionDomain as unknown as SubmissionDomain,
        eventDomain as unknown as EventDomain,
    );

    const stages = [
        buildStage(intakeStageId, EnumWorkflowStageKind.intake, 1),
        buildStage(acceptedStageId, EnumWorkflowStageKind.accepted, 2),
        buildStage(waitlistedStageId, EnumWorkflowStageKind.waitlisted, 3),
        buildStage(rejectedStageId, EnumWorkflowStageKind.rejected, 4),
    ];

    function mockHappyPath(): void {
        personDomain.getEventPersonById.mockResolvedValue(buildEventPerson());
        eventDomain.getOneById.mockResolvedValue({
            id: eventId,
            archivedAt: null,
        });
        workflowDomain.getOneById.mockResolvedValue({
            id: workflowId,
            eventId,
            personTypeId,
            stages,
        });
        reviewRepository.createInTx.mockResolvedValue(buildDecision());
        workflowDomain.moveEventPersonToKindInTx.mockResolvedValue({
            id: 'c2c2bc85-blbl-4m8g-bngh-fn8l6l5jccdd',
            eventPersonId,
            fromStageId: intakeStageId,
            toStageId: acceptedStageId,
            actor,
            reason: null,
            createdAt: dates.createdAt,
        });
        checkinDomain.issueInTx.mockResolvedValue({ id: 'token-row' });
    }

    beforeEach(() => {
        vi.clearAllMocks();
        databaseService.withTransaction.mockImplementation(cb => cb({}));
        mockHappyPath();
    });

    describe('decide', () => {
        const acceptDto: ReviewDecideRequestDto = {
            eventPersonId,
            outcome: 'accepted',
        };

        it('writes the decision, moves the person and issues the QR token in one transaction', async () => {
            const result = await domain.decide(acceptDto, actor);

            expect(databaseService.withTransaction).toHaveBeenCalledTimes(1);
            expect(reviewRepository.createInTx).toHaveBeenCalledWith(
                expect.anything(),
                {
                    eventId,
                    eventPersonId,
                    submissionId: null,
                    outcome: 'accepted',
                    reason: null,
                    source: 'review',
                    decidedBy: actor,
                    decidedAt: expect.any(Date),
                },
            );
            expect(
                workflowDomain.moveEventPersonToKindInTx,
            ).toHaveBeenCalledWith({
                tx: expect.anything(),
                eventPersonId,
                kind: EnumWorkflowStageKind.accepted,
                actor,
                reason: undefined,
                isReviewDecision: true,
                targetStageId: acceptedStageId,
            });
            expect(checkinDomain.issueInTx).toHaveBeenCalledWith(
                expect.anything(),
                eventPersonId,
            );
            expect(checkinDomain.revokeInTx).not.toHaveBeenCalled();
            expect(result).toEqual({
                ...buildDecision(),
                stageId: acceptedStageId,
            });
        });

        it('resolves the person through the submission', async () => {
            submissionDomain.getOneById.mockResolvedValue({
                id: submissionId,
                eventPersonId,
            });

            await domain.decide({ submissionId, outcome: 'waitlisted' }, actor);

            expect(personDomain.getEventPersonById).toHaveBeenCalledWith(
                eventPersonId,
            );
            expect(reviewRepository.createInTx).toHaveBeenCalledWith(
                expect.anything(),
                expect.objectContaining({
                    submissionId,
                    outcome: 'waitlisted',
                }),
            );
            expect(checkinDomain.issueInTx).not.toHaveBeenCalled();
            expect(checkinDomain.revokeInTx).toHaveBeenCalledWith(
                expect.anything(),
                eventPersonId,
            );
        });

        it('throws when the submission is not linked to a person', async () => {
            submissionDomain.getOneById.mockResolvedValue({
                id: submissionId,
                eventPersonId: null,
            });

            await expect(
                domain.decide({ submissionId, outcome: 'accepted' }, actor),
            ).rejects.toBeInstanceOf(EventPersonNotFoundException);
            expect(reviewRepository.createInTx).not.toHaveBeenCalled();
        });

        it('refuses a rejection without a reason before writing anything', async () => {
            await expect(
                domain.decide({ eventPersonId, outcome: 'rejected' }, actor),
            ).rejects.toBeInstanceOf(ReviewReasonRequiredException);
            expect(databaseService.withTransaction).not.toHaveBeenCalled();
            expect(reviewRepository.createInTx).not.toHaveBeenCalled();
        });

        it('refuses a decision on an archived event', async () => {
            eventDomain.getOneById.mockResolvedValue({
                id: eventId,
                archivedAt: dates.createdAt,
            });

            await expect(
                domain.decide(acceptDto, actor),
            ).rejects.toBeInstanceOf(EventArchivedException);
            expect(databaseService.withTransaction).not.toHaveBeenCalled();
        });

        it('refuses when two stages of the kind exist and no target was given', async () => {
            workflowDomain.getOneById.mockResolvedValue({
                id: workflowId,
                eventId,
                personTypeId,
                stages: [
                    ...stages,
                    buildStage(
                        otherAcceptedStageId,
                        EnumWorkflowStageKind.accepted,
                        5,
                    ),
                ],
            });

            await expect(
                domain.decide(acceptDto, actor),
            ).rejects.toBeInstanceOf(ReviewAmbiguousTargetException);
            expect(databaseService.withTransaction).not.toHaveBeenCalled();
        });

        it('moves to the stage the target names when several of the kind exist', async () => {
            workflowDomain.getOneById.mockResolvedValue({
                id: workflowId,
                eventId,
                personTypeId,
                stages: [
                    ...stages,
                    buildStage(
                        otherAcceptedStageId,
                        EnumWorkflowStageKind.accepted,
                        5,
                    ),
                ],
            });

            await domain.decide(
                { ...acceptDto, targetStageId: otherAcceptedStageId },
                actor,
            );

            expect(
                workflowDomain.moveEventPersonToKindInTx,
            ).toHaveBeenCalledWith(
                expect.objectContaining({
                    targetStageId: otherAcceptedStageId,
                }),
            );
        });

        it('refuses a target stage of another kind before writing anything', async () => {
            await expect(
                domain.decide(
                    { ...acceptDto, targetStageId: rejectedStageId },
                    actor,
                ),
            ).rejects.toBeInstanceOf(WorkflowInvalidTransitionException);
            expect(databaseService.withTransaction).not.toHaveBeenCalled();
        });

        it('refuses a target stage that does not exist before writing anything', async () => {
            await expect(
                domain.decide(
                    {
                        ...acceptDto,
                        targetStageId: '00000000-0000-4000-8000-000000000099',
                    },
                    actor,
                ),
            ).rejects.toBeInstanceOf(WorkflowStageNotFoundException);
            expect(databaseService.withTransaction).not.toHaveBeenCalled();
        });

        it('rolls the decision back when the workflow has no stage of the kind', async () => {
            workflowDomain.getOneById.mockResolvedValue({
                id: workflowId,
                eventId,
                personTypeId,
                stages: [stages[0]!],
            });
            workflowDomain.moveEventPersonToKindInTx.mockRejectedValue(
                new WorkflowInvalidTransitionException(
                    'No stage of kind accepted found in workflow',
                ),
            );

            await expect(
                domain.decide(acceptDto, actor),
            ).rejects.toBeInstanceOf(WorkflowInvalidTransitionException);
            expect(checkinDomain.issueInTx).not.toHaveBeenCalled();
        });
    });

    describe('decideBulk', () => {
        it('keeps deciding after an item fails and reports the typed error', async () => {
            const outcomes = await domain.decideBulk(
                {
                    items: [
                        { eventPersonId, outcome: 'accepted' },
                        { eventPersonId, outcome: 'rejected' },
                    ],
                },
                actor,
            );

            expect(outcomes).toHaveLength(2);
            expect(outcomes[0]).toMatchObject({ ok: true });
            expect(outcomes[1]).toMatchObject({
                ok: false,
                error: expect.any(ReviewReasonRequiredException),
            });
            expect(databaseService.withTransaction).toHaveBeenCalledTimes(1);
        });

        it('reports an unexpected failure on its item and keeps going', async () => {
            reviewRepository.createInTx
                .mockRejectedValueOnce(new Error('connection lost'))
                .mockResolvedValueOnce(buildDecision());

            const outcomes = await domain.decideBulk(
                {
                    items: [
                        { eventPersonId, outcome: 'accepted' },
                        { eventPersonId, outcome: 'accepted' },
                    ],
                },
                actor,
            );

            expect(outcomes[0]).toMatchObject({
                ok: false,
                error: expect.any(AppUnknownException),
            });
            expect(outcomes[1]).toMatchObject({ ok: true });
        });
    });

    describe('reopenBulk', () => {
        const reviewStageId = 'b0b0b0b0-0000-4000-8000-000000000001';

        it('sends the person back to the review stage, keeps the history and revokes the QR token', async () => {
            workflowDomain.getOneById.mockResolvedValue({
                id: workflowId,
                eventId,
                personTypeId,
                stages: [
                    ...stages,
                    buildStage(reviewStageId, EnumWorkflowStageKind.review, 5),
                ],
            });
            workflowDomain.moveEventPersonToKindInTx.mockResolvedValue({
                toStageId: reviewStageId,
            });

            const outcomes = await domain.reopenBulk(
                { items: [{ eventPersonId, reason: 'Wrong click' }] },
                actor,
            );

            expect(outcomes).toEqual([
                { ok: true, eventPersonId, stageId: reviewStageId },
            ]);
            expect(
                workflowDomain.moveEventPersonToKindInTx,
            ).toHaveBeenCalledWith({
                tx: expect.anything(),
                eventPersonId,
                kind: EnumWorkflowStageKind.review,
                actor,
                reason: 'Wrong click',
                isReviewDecision: false,
                targetStageId: reviewStageId,
            });
            expect(checkinDomain.revokeInTx).toHaveBeenCalledWith(
                expect.anything(),
                eventPersonId,
            );
            expect(reviewRepository.createInTx).not.toHaveBeenCalled();
        });

        it('falls back to the intake stage when the workflow has no review stage', async () => {
            workflowDomain.moveEventPersonToKindInTx.mockResolvedValue({
                toStageId: intakeStageId,
            });

            await domain.reopenBulk({ items: [{ eventPersonId }] }, actor);

            expect(
                workflowDomain.moveEventPersonToKindInTx,
            ).toHaveBeenCalledWith(
                expect.objectContaining({
                    kind: EnumWorkflowStageKind.intake,
                    targetStageId: intakeStageId,
                }),
            );
        });

        it('refuses an archived event and keeps going with the next person', async () => {
            eventDomain.getOneById.mockResolvedValueOnce({
                id: eventId,
                archivedAt: new Date(),
            });
            workflowDomain.moveEventPersonToKindInTx.mockResolvedValue({
                toStageId: intakeStageId,
            });

            const outcomes = await domain.reopenBulk(
                { items: [{ eventPersonId }, { eventPersonId }] },
                actor,
            );

            expect(outcomes[0]).toMatchObject({
                ok: false,
                error: expect.any(EventArchivedException),
            });
            expect(outcomes[1]).toMatchObject({ ok: true });
        });

        it('reports an unexpected failure on its item', async () => {
            workflowDomain.moveEventPersonToKindInTx.mockRejectedValue(
                new Error('boom'),
            );

            const outcomes = await domain.reopenBulk(
                { items: [{ eventPersonId }] },
                actor,
            );

            expect(outcomes[0]).toMatchObject({
                ok: false,
                error: expect.any(AppUnknownException),
            });
        });
    });

    describe('addDirectly', () => {
        const dto: ReviewAddDirectlyRequestDto = {
            eventId,
            workflowId,
            name: 'Aya Benali',
            email: 'aya@club.dz',
        };

        function mockAddDirectly(): void {
            workflowDomain.getIntakeStage.mockResolvedValue({
                id: intakeStageId,
                workflowId,
                name: 'Intake',
                kind: EnumWorkflowStageKind.intake,
                position: 1,
                ...dates,
            });
            personDomain.matchOrCreatePerson.mockResolvedValue({
                id: 'd3d3cd96-cmcm-4n9h-cohi-go9m7m6kdeee',
            });
            personDomain.findEventPersonByEventAndPerson.mockResolvedValue(
                null,
            );
            personDomain.createEventPerson.mockResolvedValue(
                buildEventPerson(),
            );
        }

        beforeEach(() => {
            mockAddDirectly();
        });

        it('creates the person at intake and records an accepted decision', async () => {
            const result = await domain.addDirectly(dto, actor);

            expect(personDomain.matchOrCreatePerson).toHaveBeenCalledWith({
                name: 'Aya Benali',
                email: 'aya@club.dz',
                discordId: null,
                organization: null,
                eventId,
                source: 'direct_add',
            });
            expect(personDomain.createEventPerson).toHaveBeenCalledWith({
                eventId,
                personId: expect.any(String),
                typeId: personTypeId,
                workflowId,
                stageId: intakeStageId,
                teamId: undefined,
                addedBy: actor,
            });
            expect(reviewRepository.createInTx).toHaveBeenCalledWith(
                expect.anything(),
                expect.objectContaining({
                    outcome: 'accepted',
                    source: 'direct_add',
                    submissionId: null,
                    decidedBy: actor,
                }),
            );
            expect(checkinDomain.issueInTx).toHaveBeenCalled();
            expect(result.stageId).toBe(acceptedStageId);
        });

        it('refuses when the person already joined the event', async () => {
            personDomain.findEventPersonByEventAndPerson.mockResolvedValue(
                buildEventPerson(),
            );

            await expect(domain.addDirectly(dto, actor)).rejects.toBeInstanceOf(
                EventPersonAlreadyExistsException,
            );
            expect(personDomain.createEventPerson).not.toHaveBeenCalled();
            expect(databaseService.withTransaction).not.toHaveBeenCalled();
        });

        it('refuses a workflow that belongs to another event', async () => {
            workflowDomain.getOneById.mockResolvedValue({
                id: workflowId,
                eventId: '99999999-9999-4999-8999-999999999999',
                personTypeId,
                stages,
            });

            await expect(domain.addDirectly(dto, actor)).rejects.toBeInstanceOf(
                WorkflowNotFoundException,
            );
        });

        it('refuses an archived event', async () => {
            eventDomain.getOneById.mockResolvedValue({
                id: eventId,
                archivedAt: dates.createdAt,
            });

            await expect(domain.addDirectly(dto, actor)).rejects.toBeInstanceOf(
                EventArchivedException,
            );
        });

        it('refuses a default workflow that no event owns', async () => {
            workflowDomain.getOneById.mockResolvedValue({
                id: workflowId,
                eventId: null,
                personTypeId,
                stages,
            });

            await expect(domain.addDirectly(dto, actor)).rejects.toBeInstanceOf(
                WorkflowNotFoundException,
            );
            expect(personDomain.matchOrCreatePerson).not.toHaveBeenCalled();
        });

        it('refuses a workflow without an accepted stage before creating anyone', async () => {
            workflowDomain.getOneById.mockResolvedValue({
                id: workflowId,
                eventId,
                personTypeId,
                stages: [stages[0]!],
            });

            await expect(domain.addDirectly(dto, actor)).rejects.toBeInstanceOf(
                WorkflowInvalidTransitionException,
            );
            expect(personDomain.matchOrCreatePerson).not.toHaveBeenCalled();
            expect(personDomain.createEventPerson).not.toHaveBeenCalled();
        });

        it('refuses a workflow with two accepted stages before creating anyone', async () => {
            workflowDomain.getOneById.mockResolvedValue({
                id: workflowId,
                eventId,
                personTypeId,
                stages: [
                    ...stages,
                    buildStage(
                        otherAcceptedStageId,
                        EnumWorkflowStageKind.accepted,
                        5,
                    ),
                ],
            });

            await expect(domain.addDirectly(dto, actor)).rejects.toBeInstanceOf(
                ReviewAmbiguousTargetException,
            );
            expect(personDomain.createEventPerson).not.toHaveBeenCalled();
        });
    });

    describe('getListOffsetByStaff', () => {
        it('passes the page and the filters through', async () => {
            reviewRepository.findWithPaginationOffsetByStaff.mockResolvedValue({
                data: [],
                total: 0,
                page: 1,
                pageSize: 20,
            });

            await domain.getListOffsetByStaff(
                { page: 1, pageSize: 20, limit: 20, offset: 0 },
                { eventId, eventPersonId },
            );

            expect(
                reviewRepository.findWithPaginationOffsetByStaff,
            ).toHaveBeenCalledWith(
                { page: 1, pageSize: 20, limit: 20, offset: 0 },
                { eventId, eventPersonId },
            );
        });
    });
});
