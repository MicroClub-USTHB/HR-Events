import { EventArchivedException } from '@modules/event/exceptions/event.archived.exception';
import type { EventDomain } from '@modules/event/domains/event.domain';
import { PersonDomain } from '@modules/person/domains/person.domain';
import { PersonTypeDomain } from '@modules/person/domains/person.type.domain';
import { EnumWorkflowStageKind } from '@modules/workflow/enums/workflow.stage-kind.enum';
import { WorkflowDecisionRequiredException } from '@modules/workflow/exceptions/workflow.decision-required.exception';
import { WorkflowDefaultAlreadyExistsException } from '@modules/workflow/exceptions/workflow.default-already-exists.exception';
import { WorkflowHoldsEventPersonsException } from '@modules/workflow/exceptions/workflow.workflow-holds-event-persons.exception';
import { WorkflowInvalidTransitionException } from '@modules/workflow/exceptions/workflow.invalid-transition.exception';
import { WorkflowStageNotFoundException } from '@modules/workflow/exceptions/workflow.stage-not-found.exception';
import { WorkflowMissingIntakeException } from '@modules/workflow/exceptions/workflow.missing-intake.exception';
import { WorkflowMultipleIntakeStagesException } from '@modules/workflow/exceptions/workflow.multiple-intake-stages.exception';
import { WorkflowNameTakenException } from '@modules/workflow/exceptions/workflow.name-taken.exception';
import { WorkflowNotFoundException } from '@modules/workflow/exceptions/workflow.not-found.exception';
import { WorkflowReviewRequiredException } from '@modules/workflow/exceptions/workflow.review-required.exception';
import { WorkflowStageHoldsEventPersonsException } from '@modules/workflow/exceptions/workflow.stage-holds-event-persons.exception';
import { WorkflowStageReorderInvalidException } from '@modules/workflow/exceptions/workflow.stage-reorder-invalid.exception';
import { WorkflowSourceInvalidException } from '@modules/workflow/exceptions/workflow.source-invalid.exception';
import { WorkflowTypeArchivedException } from '@modules/workflow/exceptions/workflow.type-archived.exception';
import { WorkflowTypeLockedException } from '@modules/workflow/exceptions/workflow.type-locked.exception';
import { WorkflowDomain } from '@modules/workflow/domains/workflow.domain';
import type { IWorkflow } from '@modules/workflow/interfaces/workflow.interface';
import type { IWorkflowStage } from '@modules/workflow/interfaces/workflow.stage.interface';
import type { IStageTransition } from '@modules/workflow/interfaces/workflow.transition.interface';
import type { StageTransitionRepository } from '@modules/workflow/repositories/workflow.transition.repository';
import type { WorkflowRepository } from '@modules/workflow/repositories/workflow.repository';
import type { WorkflowStageRepository } from '@modules/workflow/repositories/workflow.stage.repository';
import { WorkflowUtil } from '@modules/workflow/utils/workflow.util';
import type { DatabaseService } from '@common/database/services/database.service';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';

const eventId = '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11';
const personTypeId = '1c1c9c7f-9f1f-4b64-9b54-3b6f4f3e0f22';
const workflowId = '2d2d0d8a-0a2a-4c75-0c65-4c7a5a4f1a33';
const stageId = '3e3e1e9b-1b3b-4d86-1d76-5d8b6b5a2b44';
const eventPersonId = '4f4f2f0c-2c4c-4e97-2e87-6e9c7c6b3c55';
const tx = {} as unknown as IDatabaseTransactionClient;

const dates = {
    createdAt: new Date('2026-10-01T00:00:00Z'),
    updatedAt: new Date('2026-10-01T00:00:00Z'),
};

function buildWorkflow(overrides: Partial<IWorkflow> = {}): IWorkflow {
    return {
        id: workflowId,
        eventId,
        name: 'Participants',
        personTypeId,
        isDefault: false,
        ...dates,
        ...overrides,
    };
}

function buildStage(overrides: Partial<IWorkflowStage> = {}): IWorkflowStage {
    return {
        id: stageId,
        workflowId,
        name: 'Intake',
        kind: EnumWorkflowStageKind.intake,
        position: 1,
        ...dates,
        ...overrides,
    };
}

function buildTransition(
    overrides: Partial<IStageTransition> = {},
): IStageTransition {
    return {
        id: '5a5a3a1d-3d5d-4f08-3f98-7f0d8d7c4d66',
        eventPersonId,
        fromStageId: null,
        toStageId: stageId,
        actor: 'system',
        reason: null,
        createdAt: dates.createdAt,
        ...overrides,
    };
}

describe('WorkflowDomain', () => {
    const workflowRepository = {
        findAllByEventId: vi.fn(),
        findOneById: vi.fn(),
        findOneByEventIdAndName: vi.fn(),
        findOneDefaultByPersonTypeId: vi.fn(),
        create: vi.fn(),
        createInTx: vi.fn(),
        updateById: vi.fn(),
        deleteById: vi.fn(),
    };
    const workflowStageRepository = {
        findAllByWorkflowId: vi.fn(),
        findAllByWorkflowIds: vi.fn(),
        findOneById: vi.fn(),
        create: vi.fn(),
        createManyInTx: vi.fn(),
        updateById: vi.fn(),
        reorderInTx: vi.fn(),
        deleteById: vi.fn(),
    };
    const stageTransitionRepository = {
        findAllByEventPersonId: vi.fn(),
        create: vi.fn(),
        createInTx: vi.fn(),
    };
    const eventDomain = {
        getOneById: vi.fn(),
    };
    const personTypeDomain = {
        getOneById: vi.fn(),
    };
    const personDomain = {
        getEventPersonById: vi.fn(),
        getEventPersonByIdForUpdateInTx: vi.fn(),
        countByWorkflowId: vi.fn(),
        countByStageId: vi.fn(),
        moveStageInTx: vi.fn(),
    };
    const databaseService = {
        withTransaction: vi.fn(cb => cb({})),
    };

    const domain = new WorkflowDomain(
        workflowRepository as unknown as WorkflowRepository,
        workflowStageRepository as unknown as WorkflowStageRepository,
        stageTransitionRepository as unknown as StageTransitionRepository,
        eventDomain as unknown as EventDomain,
        personTypeDomain as unknown as PersonTypeDomain,
        personDomain as unknown as PersonDomain,
        new WorkflowUtil(),
        databaseService as unknown as DatabaseService,
    );

    beforeEach(() => {
        vi.clearAllMocks();
        eventDomain.getOneById.mockResolvedValue({
            id: eventId,
            archivedAt: null,
        });
        personTypeDomain.getOneById.mockResolvedValue({
            id: personTypeId,
            isBuiltin: true,
            archivedAt: null,
        });
        personDomain.countByWorkflowId.mockResolvedValue(0);
        personDomain.countByStageId.mockResolvedValue(0);
    });

    describe('getListByStaff', () => {
        it('returns workflows with their associated stages', async () => {
            const wf = buildWorkflow();
            const stage = buildStage();
            workflowRepository.findAllByEventId.mockResolvedValue([wf]);
            workflowStageRepository.findAllByWorkflowIds.mockResolvedValue([
                stage,
            ]);

            const result = await domain.getListByStaff(eventId);

            expect(result).toEqual([{ ...wf, stages: [stage] }]);
            expect(workflowRepository.findAllByEventId).toHaveBeenCalledWith(
                eventId,
            );
            expect(
                workflowStageRepository.findAllByWorkflowIds,
            ).toHaveBeenCalledWith([wf.id]);
        });

        it('returns empty array when no workflows match', async () => {
            workflowRepository.findAllByEventId.mockResolvedValue([]);

            const result = await domain.getListByStaff(eventId);

            expect(result).toEqual([]);
            expect(
                workflowStageRepository.findAllByWorkflowIds,
            ).not.toHaveBeenCalled();
        });
    });

    describe('getOneById', () => {
        it('returns workflow with its stages', async () => {
            const wf = buildWorkflow();
            const stage = buildStage();
            workflowRepository.findOneById.mockResolvedValue(wf);
            workflowStageRepository.findAllByWorkflowId.mockResolvedValue([
                stage,
            ]);

            const result = await domain.getOneById(workflowId);

            expect(result).toEqual({ ...wf, stages: [stage] });
        });

        it('throws WorkflowNotFoundException when workflow does not exist', async () => {
            workflowRepository.findOneById.mockResolvedValue(null);

            await expect(domain.getOneById(workflowId)).rejects.toBeInstanceOf(
                WorkflowNotFoundException,
            );
        });
    });

    describe('create', () => {
        it('creates a workflow with default builtin stages for a participant type', async () => {
            const wf = buildWorkflow();
            workflowRepository.findOneByEventIdAndName.mockResolvedValue(null);
            workflowRepository.createInTx.mockResolvedValue(wf);
            workflowStageRepository.createManyInTx.mockResolvedValue([
                buildStage(),
            ]);

            await domain.create({
                eventId,
                name: '  Participants  ',
                personTypeId,
            });

            expect(workflowRepository.createInTx).toHaveBeenCalledWith(
                expect.anything(),
                expect.objectContaining({
                    name: 'Participants',
                    eventId,
                    personTypeId,
                }),
            );
            expect(workflowStageRepository.createManyInTx).toHaveBeenCalledWith(
                expect.anything(),
                expect.arrayContaining([
                    expect.objectContaining({
                        kind: EnumWorkflowStageKind.intake,
                    }),
                    expect.objectContaining({
                        kind: EnumWorkflowStageKind.review,
                    }),
                    expect.objectContaining({
                        kind: EnumWorkflowStageKind.accepted,
                    }),
                ]),
            );
        });

        it('creates a workflow with default non-builtin stages', async () => {
            personTypeDomain.getOneById.mockResolvedValue({
                id: personTypeId,
                isBuiltin: false,
                archivedAt: null,
            });
            const wf = buildWorkflow();
            workflowRepository.findOneByEventIdAndName.mockResolvedValue(null);
            workflowRepository.createInTx.mockResolvedValue(wf);
            workflowStageRepository.createManyInTx.mockResolvedValue([]);

            await domain.create({
                eventId,
                name: 'Guests',
                personTypeId,
            });

            expect(workflowStageRepository.createManyInTx).toHaveBeenCalledWith(
                expect.anything(),
                [
                    expect.objectContaining({
                        kind: EnumWorkflowStageKind.intake,
                    }),
                    expect.objectContaining({
                        kind: EnumWorkflowStageKind.accepted,
                    }),
                    expect.objectContaining({
                        kind: EnumWorkflowStageKind.attended,
                    }),
                ],
            );
        });

        it('clones stages when fromWorkflowId is supplied', async () => {
            const sourceWf = buildWorkflow({
                id: 'source-id',
                eventId: null,
                isDefault: true,
            });
            const sourceStage = buildStage({
                id: 'source-stage',
                name: 'Custom',
            });
            workflowRepository.findOneById.mockResolvedValue(sourceWf);
            workflowStageRepository.findAllByWorkflowId.mockResolvedValue([
                sourceStage,
            ]);

            workflowRepository.findOneByEventIdAndName.mockResolvedValue(null);
            workflowRepository.createInTx.mockResolvedValue(buildWorkflow());
            workflowStageRepository.createManyInTx.mockResolvedValue([]);

            await domain.create({
                eventId,
                name: 'New WF',
                personTypeId,
                fromWorkflowId: 'source-id',
            });

            expect(workflowStageRepository.createManyInTx).toHaveBeenCalledWith(
                expect.anything(),
                [
                    expect.objectContaining({
                        name: 'Custom',
                        kind: sourceStage.kind,
                        position: sourceStage.position,
                    }),
                ],
            );
        });

        it.each([
            ['is not a default', { eventId, isDefault: false }],
            [
                'belongs to another person type',
                {
                    eventId: null,
                    isDefault: true,
                    personTypeId: 'f1e2d3c4-b5a6-4978-8a6b-5c4d3e2f1a0b',
                },
            ],
        ])(
            'throws WorkflowSourceInvalidException when the source %s',
            async (_label, overrides) => {
                workflowRepository.findOneById.mockResolvedValue(
                    buildWorkflow({ id: 'source-id', ...overrides }),
                );
                workflowStageRepository.findAllByWorkflowId.mockResolvedValue(
                    [],
                );
                workflowRepository.findOneByEventIdAndName.mockResolvedValue(
                    null,
                );

                await expect(
                    domain.create({
                        eventId,
                        name: 'New WF',
                        personTypeId,
                        fromWorkflowId: 'source-id',
                    }),
                ).rejects.toBeInstanceOf(WorkflowSourceInvalidException);
                expect(workflowRepository.createInTx).not.toHaveBeenCalled();
            },
        );

        it('throws EventArchivedException when event is archived', async () => {
            eventDomain.getOneById.mockResolvedValue({
                id: eventId,
                archivedAt: new Date(),
            });

            await expect(
                domain.create({ eventId, name: 'WF', personTypeId }),
            ).rejects.toBeInstanceOf(EventArchivedException);
        });

        it('throws WorkflowTypeArchivedException when person type is archived', async () => {
            personTypeDomain.getOneById.mockResolvedValue({
                id: personTypeId,
                archivedAt: new Date(),
            });

            await expect(
                domain.create({ eventId, name: 'WF', personTypeId }),
            ).rejects.toBeInstanceOf(WorkflowTypeArchivedException);
        });

        it('throws WorkflowDefaultAlreadyExistsException when a default exists for type', async () => {
            workflowRepository.findOneDefaultByPersonTypeId.mockResolvedValue(
                buildWorkflow({ eventId: null, isDefault: true }),
            );

            await expect(
                domain.create({ eventId: null, name: 'Default', personTypeId }),
            ).rejects.toBeInstanceOf(WorkflowDefaultAlreadyExistsException);
        });

        it('throws WorkflowNameTakenException when workflow name exists in event', async () => {
            workflowRepository.findOneByEventIdAndName.mockResolvedValue(
                buildWorkflow(),
            );

            await expect(
                domain.create({ eventId, name: 'Participants', personTypeId }),
            ).rejects.toBeInstanceOf(WorkflowNameTakenException);
        });
    });

    describe('seedEventFromDefaults', () => {
        const staffTypeId = '6b6b4b2e-4e6e-4a19-4a09-8a1e9e8d5e77';
        const participantDefault = buildWorkflow({
            id: 'a1a1a1a1-0000-4000-8000-000000000001',
            eventId: null,
            name: 'Default Participant',
            isDefault: true,
        });
        const staffDefault = buildWorkflow({
            id: 'a1a1a1a1-0000-4000-8000-000000000002',
            eventId: null,
            name: 'Default Staff',
            personTypeId: staffTypeId,
            isDefault: true,
        });

        it('copies the default of each built-in type into the event', async () => {
            workflowRepository.findAllByEventId.mockImplementation(
                async (id: string | null) =>
                    id === null ? [participantDefault, staffDefault] : [],
            );
            const create = vi
                .spyOn(domain, 'create')
                .mockResolvedValue({ ...buildWorkflow(), stages: [] });

            const result = await domain.seedEventFromDefaults(eventId);

            expect(result).toHaveLength(2);
            expect(create).toHaveBeenCalledWith({
                eventId,
                name: 'Participant',
                personTypeId,
                fromWorkflowId: participantDefault.id,
            });
            expect(create).toHaveBeenCalledWith({
                eventId,
                name: 'Staff',
                personTypeId: staffTypeId,
                fromWorkflowId: staffDefault.id,
            });
            create.mockRestore();
        });

        it('skips a type the event already has a workflow for', async () => {
            workflowRepository.findAllByEventId.mockImplementation(
                async (id: string | null) =>
                    id === null ? [participantDefault] : [buildWorkflow()],
            );
            const create = vi.spyOn(domain, 'create');

            await expect(
                domain.seedEventFromDefaults(eventId),
            ).resolves.toEqual([]);
            expect(create).not.toHaveBeenCalled();
            create.mockRestore();
        });

        it('skips defaults of types that are not built in', async () => {
            workflowRepository.findAllByEventId.mockImplementation(
                async (id: string | null) =>
                    id === null ? [participantDefault] : [],
            );
            personTypeDomain.getOneById.mockResolvedValue({
                id: personTypeId,
                isBuiltin: false,
                archivedAt: null,
            });
            const create = vi.spyOn(domain, 'create');

            await expect(
                domain.seedEventFromDefaults(eventId),
            ).resolves.toEqual([]);
            expect(create).not.toHaveBeenCalled();
            create.mockRestore();
        });

        it('refuses an archived event', async () => {
            eventDomain.getOneById.mockResolvedValue({
                id: eventId,
                archivedAt: new Date(),
            });

            await expect(
                domain.seedEventFromDefaults(eventId),
            ).rejects.toBeInstanceOf(EventArchivedException);
        });
    });

    describe('update', () => {
        it('renames workflow and updates attributes', async () => {
            const wf = buildWorkflow();
            workflowRepository.findOneById.mockResolvedValue(wf);
            workflowStageRepository.findAllByWorkflowId.mockResolvedValue([]);
            workflowRepository.findOneByEventIdAndName.mockResolvedValue(null);

            await domain.update(workflowId, { name: 'New Name' });

            expect(workflowRepository.updateById).toHaveBeenCalledWith(
                workflowId,
                expect.objectContaining({ name: 'New Name' }),
            );
        });

        it('throws WorkflowTypeLockedException when changing type if workflow holds persons', async () => {
            const wf = buildWorkflow();
            workflowRepository.findOneById.mockResolvedValue(wf);
            workflowStageRepository.findAllByWorkflowId.mockResolvedValue([]);
            personDomain.countByWorkflowId.mockResolvedValue(2);

            await expect(
                domain.update(workflowId, { personTypeId: 'new-type-id' }),
            ).rejects.toBeInstanceOf(WorkflowTypeLockedException);
        });

        it('throws WorkflowDefaultAlreadyExistsException when a default moves to a type that has one', async () => {
            workflowRepository.findOneById.mockResolvedValue(
                buildWorkflow({ eventId: null, isDefault: true }),
            );
            workflowStageRepository.findAllByWorkflowId.mockResolvedValue([]);
            personDomain.countByWorkflowId.mockResolvedValue(0);
            personTypeDomain.getOneById.mockResolvedValue({
                id: 'jury-type',
                isBuiltin: false,
                archivedAt: null,
            });
            workflowRepository.findOneDefaultByPersonTypeId.mockResolvedValue(
                buildWorkflow({ id: 'jury-default', eventId: null }),
            );

            await expect(
                domain.update(workflowId, { personTypeId: 'jury-type' }),
            ).rejects.toBeInstanceOf(WorkflowDefaultAlreadyExistsException);
            expect(workflowRepository.updateById).not.toHaveBeenCalled();
        });

        it('throws WorkflowReviewRequiredException when changing to builtin without review stage', async () => {
            const wf = buildWorkflow();
            workflowRepository.findOneById.mockResolvedValue(wf);
            workflowStageRepository.findAllByWorkflowId.mockResolvedValue([
                buildStage({ kind: EnumWorkflowStageKind.intake }),
            ]);
            personDomain.countByWorkflowId.mockResolvedValue(0);
            personTypeDomain.getOneById.mockResolvedValue({
                id: 'builtin-type',
                isBuiltin: true,
                archivedAt: null,
            });

            await expect(
                domain.update(workflowId, { personTypeId: 'builtin-type' }),
            ).rejects.toBeInstanceOf(WorkflowReviewRequiredException);
        });

        it('throws WorkflowNameTakenException when new name already exists', async () => {
            const wf = buildWorkflow();
            workflowRepository.findOneById.mockResolvedValue(wf);
            workflowStageRepository.findAllByWorkflowId.mockResolvedValue([]);
            workflowRepository.findOneByEventIdAndName.mockResolvedValue(
                buildWorkflow({ id: 'other-id' }),
            );

            await expect(
                domain.update(workflowId, { name: 'Existing' }),
            ).rejects.toBeInstanceOf(WorkflowNameTakenException);
        });
    });

    describe('delete', () => {
        it('deletes workflow when it holds 0 persons', async () => {
            const wf = buildWorkflow();
            workflowRepository.findOneById.mockResolvedValue(wf);
            workflowStageRepository.findAllByWorkflowId.mockResolvedValue([]);
            personDomain.countByWorkflowId.mockResolvedValue(0);

            await domain.delete(workflowId);

            expect(workflowRepository.deleteById).toHaveBeenCalledWith(
                workflowId,
            );
        });

        it('throws WorkflowHoldsEventPersonsException when persons are in workflow', async () => {
            const wf = buildWorkflow();
            workflowRepository.findOneById.mockResolvedValue(wf);
            workflowStageRepository.findAllByWorkflowId.mockResolvedValue([]);
            personDomain.countByWorkflowId.mockResolvedValue(3);

            await expect(domain.delete(workflowId)).rejects.toBeInstanceOf(
                WorkflowHoldsEventPersonsException,
            );
            expect(workflowRepository.deleteById).not.toHaveBeenCalled();
        });
    });

    describe('stage management', () => {
        it('creates a stage', async () => {
            const wf = buildWorkflow();
            workflowRepository.findOneById.mockResolvedValue(wf);
            workflowStageRepository.findAllByWorkflowId.mockResolvedValue([
                buildStage(),
            ]);
            workflowStageRepository.create.mockResolvedValue(
                buildStage({
                    id: 'new-stage',
                    kind: EnumWorkflowStageKind.checkpoint,
                }),
            );

            await domain.createStage({
                workflowId,
                name: 'Checkpoint 1',
                kind: EnumWorkflowStageKind.checkpoint,
            });

            expect(workflowStageRepository.create).toHaveBeenCalledWith(
                expect.objectContaining({
                    workflowId,
                    name: 'Checkpoint 1',
                    kind: EnumWorkflowStageKind.checkpoint,
                    position: 2,
                }),
            );
        });

        it('refuses to add a second intake stage', async () => {
            const wf = buildWorkflow();
            workflowRepository.findOneById.mockResolvedValue(wf);
            workflowStageRepository.findAllByWorkflowId.mockResolvedValue([
                buildStage({ kind: EnumWorkflowStageKind.intake }),
            ]);

            await expect(
                domain.createStage({
                    workflowId,
                    name: 'Second Intake',
                    kind: EnumWorkflowStageKind.intake,
                }),
            ).rejects.toBeInstanceOf(WorkflowMultipleIntakeStagesException);
        });

        it('updates a stage', async () => {
            const stage = buildStage();
            workflowStageRepository.findOneById.mockResolvedValue(stage);
            workflowRepository.findOneById.mockResolvedValue(buildWorkflow());
            workflowStageRepository.findAllByWorkflowId.mockResolvedValue([
                stage,
            ]);
            workflowStageRepository.updateById.mockResolvedValue({
                ...stage,
                name: 'Registered',
            });

            const updated = await domain.updateStage(stageId, {
                name: 'Registered',
            });

            expect(updated.name).toBe('Registered');
        });

        it('refuses to change an intake stage kind', async () => {
            const stage = buildStage({ kind: EnumWorkflowStageKind.intake });
            workflowStageRepository.findOneById.mockResolvedValue(stage);
            workflowRepository.findOneById.mockResolvedValue(buildWorkflow());
            workflowStageRepository.findAllByWorkflowId.mockResolvedValue([
                stage,
            ]);

            await expect(
                domain.updateStage(stageId, {
                    kind: EnumWorkflowStageKind.review,
                }),
            ).rejects.toBeInstanceOf(WorkflowMissingIntakeException);
        });

        it('refuses to delete an intake stage', async () => {
            const stage = buildStage({ kind: EnumWorkflowStageKind.intake });
            workflowStageRepository.findOneById.mockResolvedValue(stage);
            workflowRepository.findOneById.mockResolvedValue(buildWorkflow());
            workflowStageRepository.findAllByWorkflowId.mockResolvedValue([
                stage,
            ]);
            personDomain.countByStageId.mockResolvedValue(0);

            await expect(domain.deleteStage(stageId)).rejects.toBeInstanceOf(
                WorkflowMissingIntakeException,
            );
        });

        it('refuses to delete the only review stage in a participant workflow', async () => {
            const intake = buildStage({
                id: 's1',
                kind: EnumWorkflowStageKind.intake,
            });
            const review = buildStage({
                id: 's2',
                kind: EnumWorkflowStageKind.review,
            });
            workflowStageRepository.findOneById.mockResolvedValue(review);
            workflowRepository.findOneById.mockResolvedValue(buildWorkflow());
            workflowStageRepository.findAllByWorkflowId.mockResolvedValue([
                intake,
                review,
            ]);
            personDomain.countByStageId.mockResolvedValue(0);
            personTypeDomain.getOneById.mockResolvedValue({
                id: personTypeId,
                isBuiltin: true,
                archivedAt: null,
            });

            await expect(domain.deleteStage('s2')).rejects.toBeInstanceOf(
                WorkflowReviewRequiredException,
            );
        });

        it('refuses to delete a stage that holds event persons', async () => {
            const stage = buildStage({
                kind: EnumWorkflowStageKind.checkpoint,
            });
            workflowStageRepository.findOneById.mockResolvedValue(stage);
            workflowRepository.findOneById.mockResolvedValue(buildWorkflow());
            workflowStageRepository.findAllByWorkflowId.mockResolvedValue([
                stage,
            ]);
            personDomain.countByStageId.mockResolvedValue(5);

            await expect(domain.deleteStage(stageId)).rejects.toBeInstanceOf(
                WorkflowStageHoldsEventPersonsException,
            );
            expect(workflowStageRepository.deleteById).not.toHaveBeenCalled();
        });

        it('reorders stages', async () => {
            const s1 = buildStage({ id: 's1', position: 1 });
            const s2 = buildStage({ id: 's2', position: 2 });
            workflowRepository.findOneById.mockResolvedValue(buildWorkflow());
            workflowStageRepository.findAllByWorkflowId.mockResolvedValue([
                s1,
                s2,
            ]);

            await domain.reorderStages(workflowId, ['s2', 's1']);

            expect(workflowStageRepository.reorderInTx).toHaveBeenCalledWith(
                expect.anything(),
                [
                    { id: 's2', position: 1 },
                    { id: 's1', position: 2 },
                ],
            );
        });

        it('refuses reorder when stage IDs do not match', async () => {
            const s1 = buildStage({ id: 's1', position: 1 });
            workflowRepository.findOneById.mockResolvedValue(buildWorkflow());
            workflowStageRepository.findAllByWorkflowId.mockResolvedValue([s1]);

            await expect(
                domain.reorderStages(workflowId, ['wrong-id']),
            ).rejects.toBeInstanceOf(WorkflowStageReorderInvalidException);
        });
    });

    describe('transitions', () => {
        it('refuses moving to accepted without a review decision', async () => {
            personDomain.getEventPersonById.mockResolvedValue({
                id: eventPersonId,
                workflowId,
                stageId,
            });
            workflowStageRepository.findOneById.mockResolvedValue(
                buildStage({
                    id: 'accepted-stage',
                    kind: EnumWorkflowStageKind.accepted,
                }),
            );

            await expect(
                domain.moveToStage({
                    eventPersonId,
                    toStageId: 'accepted-stage',
                    actor: 'staff-1',
                    isReviewDecision: false,
                }),
            ).rejects.toBeInstanceOf(WorkflowDecisionRequiredException);
        });

        it('allows moving to accepted on behalf of a review decision', async () => {
            personDomain.getEventPersonById.mockResolvedValue({
                id: eventPersonId,
                workflowId,
                stageId,
            });
            workflowStageRepository.findOneById.mockResolvedValue(
                buildStage({
                    id: 'accepted-stage',
                    kind: EnumWorkflowStageKind.accepted,
                }),
            );
            const transition = buildTransition();
            stageTransitionRepository.createInTx.mockResolvedValue(transition);

            const result = await domain.moveToStage({
                eventPersonId,
                toStageId: 'accepted-stage',
                actor: 'reviewer-1',
                reason: 'Qualified',
                isReviewDecision: true,
            });

            expect(result).toBe(transition);
            expect(personDomain.moveStageInTx).toHaveBeenCalledWith(
                expect.anything(),
                eventPersonId,
                'accepted-stage',
            );
            expect(stageTransitionRepository.createInTx).toHaveBeenCalledWith(
                expect.anything(),
                {
                    eventPersonId,
                    fromStageId: stageId,
                    toStageId: 'accepted-stage',
                    actor: 'reviewer-1',
                    reason: 'Qualified',
                },
            );
        });

        it('refuses moving to a stage from a different workflow', async () => {
            personDomain.getEventPersonById.mockResolvedValue({
                id: eventPersonId,
                workflowId,
                stageId,
            });
            workflowStageRepository.findOneById.mockResolvedValue(
                buildStage({ workflowId: 'other-wf' }),
            );

            await expect(
                domain.moveToStage({
                    eventPersonId,
                    toStageId: stageId,
                    actor: 'system',
                }),
            ).rejects.toBeInstanceOf(WorkflowInvalidTransitionException);
        });

        it('moves to kind by looking up the stage of that kind', async () => {
            personDomain.getEventPersonById.mockResolvedValue({
                id: eventPersonId,
                workflowId,
                stageId,
            });
            const attendedStage = buildStage({
                id: 'attended-id',
                kind: EnumWorkflowStageKind.attended,
            });
            workflowStageRepository.findAllByWorkflowId.mockResolvedValue([
                buildStage(),
                attendedStage,
            ]);
            workflowStageRepository.findOneById.mockResolvedValue(
                attendedStage,
            );
            const transition = buildTransition();
            stageTransitionRepository.createInTx.mockResolvedValue(transition);

            await domain.moveToKind({
                eventPersonId,
                kind: EnumWorkflowStageKind.attended,
                actor: 'scanner-1',
            });

            expect(personDomain.moveStageInTx).toHaveBeenCalledWith(
                expect.anything(),
                eventPersonId,
                'attended-id',
            );
        });

        it('returns the stage an event person currently sits at', async () => {
            personDomain.getEventPersonByIdForUpdateInTx.mockResolvedValue({
                id: eventPersonId,
                workflowId,
                stageId,
            });
            const current = buildStage({
                id: 'current-stage',
                kind: EnumWorkflowStageKind.accepted,
            });
            workflowStageRepository.findOneById.mockResolvedValue(current);

            await expect(
                domain.getEventPersonStageForUpdateInTx(tx, eventPersonId),
            ).resolves.toBe(current);
            expect(
                personDomain.getEventPersonByIdForUpdateInTx,
            ).toHaveBeenCalledWith(tx, eventPersonId);
        });

        it('throws when the event person stage row is missing', async () => {
            personDomain.getEventPersonByIdForUpdateInTx.mockResolvedValue({
                id: eventPersonId,
                workflowId,
                stageId,
            });
            workflowStageRepository.findOneById.mockResolvedValue(null);

            await expect(
                domain.getEventPersonStageForUpdateInTx(tx, eventPersonId),
            ).rejects.toBeInstanceOf(WorkflowStageNotFoundException);
        });

        it('moves an event person to a kind inside the caller transaction', async () => {
            personDomain.getEventPersonByIdForUpdateInTx.mockResolvedValue({
                id: eventPersonId,
                workflowId,
                stageId,
            });
            workflowStageRepository.findAllByWorkflowId.mockResolvedValue([
                buildStage(),
                buildStage({
                    id: 'attended-id',
                    kind: EnumWorkflowStageKind.attended,
                }),
            ]);
            const transition = buildTransition();
            stageTransitionRepository.createInTx.mockResolvedValue(transition);

            const result = await domain.moveEventPersonToKindInTx({
                tx,
                eventPersonId,
                kind: EnumWorkflowStageKind.attended,
                actor: 'scanner-1',
            });

            expect(result).toBe(transition);
            expect(personDomain.moveStageInTx).toHaveBeenCalledWith(
                tx,
                eventPersonId,
                'attended-id',
            );
            expect(stageTransitionRepository.createInTx).toHaveBeenCalledWith(
                tx,
                {
                    eventPersonId,
                    fromStageId: stageId,
                    toStageId: 'attended-id',
                    actor: 'scanner-1',
                    reason: null,
                },
            );
        });

        it('refuses moving to a review kind in a transaction without a decision', async () => {
            await expect(
                domain.moveEventPersonToKindInTx({
                    tx,
                    eventPersonId,
                    kind: EnumWorkflowStageKind.accepted,
                    actor: 'scanner-1',
                }),
            ).rejects.toBeInstanceOf(WorkflowDecisionRequiredException);
            expect(personDomain.moveStageInTx).not.toHaveBeenCalled();
        });

        it('refuses moving to a kind the workflow has no stage of', async () => {
            personDomain.getEventPersonByIdForUpdateInTx.mockResolvedValue({
                id: eventPersonId,
                workflowId,
                stageId,
            });
            workflowStageRepository.findAllByWorkflowId.mockResolvedValue([
                buildStage(),
            ]);

            await expect(
                domain.moveEventPersonToKindInTx({
                    tx,
                    eventPersonId,
                    kind: EnumWorkflowStageKind.attended,
                    actor: 'scanner-1',
                }),
            ).rejects.toBeInstanceOf(WorkflowInvalidTransitionException);
        });

        it('picks the target stage when several stages of the kind exist', async () => {
            personDomain.getEventPersonByIdForUpdateInTx.mockResolvedValue({
                id: eventPersonId,
                workflowId,
                stageId,
            });
            workflowStageRepository.findAllByWorkflowId.mockResolvedValue([
                buildStage(),
                buildStage({
                    id: 'accepted-a',
                    kind: EnumWorkflowStageKind.accepted,
                }),
                buildStage({
                    id: 'accepted-b',
                    kind: EnumWorkflowStageKind.accepted,
                }),
            ]);
            const transition = buildTransition({ toStageId: 'accepted-b' });
            stageTransitionRepository.createInTx.mockResolvedValue(transition);

            const result = await domain.moveEventPersonToKindInTx({
                tx,
                eventPersonId,
                kind: EnumWorkflowStageKind.accepted,
                actor: 'hr-1',
                isReviewDecision: true,
                targetStageId: 'accepted-b',
            });

            expect(result).toBe(transition);
            expect(personDomain.moveStageInTx).toHaveBeenCalledWith(
                tx,
                eventPersonId,
                'accepted-b',
            );
        });

        it('refuses a target stage of another kind', async () => {
            personDomain.getEventPersonByIdForUpdateInTx.mockResolvedValue({
                id: eventPersonId,
                workflowId,
                stageId,
            });
            workflowStageRepository.findAllByWorkflowId.mockResolvedValue([
                buildStage({
                    id: 'rejected-a',
                    kind: EnumWorkflowStageKind.rejected,
                }),
            ]);

            await expect(
                domain.moveEventPersonToKindInTx({
                    tx,
                    eventPersonId,
                    kind: EnumWorkflowStageKind.accepted,
                    actor: 'hr-1',
                    isReviewDecision: true,
                    targetStageId: 'rejected-a',
                }),
            ).rejects.toBeInstanceOf(WorkflowInvalidTransitionException);
            expect(personDomain.moveStageInTx).not.toHaveBeenCalled();
        });

        it('returns transition history for an event person', async () => {
            personDomain.getEventPersonById.mockResolvedValue({
                id: eventPersonId,
            });
            const transitions = [buildTransition()];
            stageTransitionRepository.findAllByEventPersonId.mockResolvedValue(
                transitions,
            );

            const history = await domain.getHistory(eventPersonId);

            expect(history).toBe(transitions);
            expect(
                stageTransitionRepository.findAllByEventPersonId,
            ).toHaveBeenCalledWith(eventPersonId);
        });
    });
});
