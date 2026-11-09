import type { WorkflowDomain } from '@modules/workflow/domains/workflow.domain';
import { EnumWorkflowStageKind } from '@modules/workflow/enums/workflow.stage-kind.enum';
import type { IWorkflowWithStages } from '@modules/workflow/interfaces/workflow.interface';
import type { IWorkflowStage } from '@modules/workflow/interfaces/workflow.stage.interface';
import type { IStageTransition } from '@modules/workflow/interfaces/workflow.transition.interface';
import { WorkflowHttpService } from '@modules/workflow/services/workflow.http.service';

const dates = {
    createdAt: new Date('2026-10-01T00:00:00Z'),
    updatedAt: new Date('2026-10-01T00:00:00Z'),
};

const stage: IWorkflowStage = {
    id: '3e3e1e9b-1b3b-4d86-1d76-5d8b6b5a2b44',
    workflowId: '2d2d0d8a-0a2a-4c75-0c65-4c7a5a4f1a33',
    name: 'Intake',
    kind: EnumWorkflowStageKind.intake,
    position: 1,
    ...dates,
};

const workflow: IWorkflowWithStages = {
    id: '2d2d0d8a-0a2a-4c75-0c65-4c7a5a4f1a33',
    eventId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
    name: 'Participants',
    personTypeId: '1c1c9c7f-9f1f-4b64-9b54-3b6f4f3e0f22',
    isDefault: false,
    stages: [stage],
    ...dates,
};

const transition: IStageTransition = {
    id: '5a5a3a1d-3d5d-4f08-3f98-7f0d8d7c4d66',
    eventPersonId: '4f4f2f0c-2c4c-4e97-2e87-6e9c7c6b3c55',
    fromStageId: null,
    toStageId: stage.id,
    actor: 'system',
    reason: null,
    createdAt: dates.createdAt,
};

describe('WorkflowHttpService', () => {
    const workflowDomain = {
        getListByStaff: vi.fn(),
        getOneById: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        createStage: vi.fn(),
        updateStage: vi.fn(),
        reorderStages: vi.fn(),
        deleteStage: vi.fn(),
        getHistory: vi.fn(),
    };
    const service = new WorkflowHttpService(
        workflowDomain as unknown as WorkflowDomain,
    );

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('maps getListByStaff results to DTOs', async () => {
        workflowDomain.getListByStaff.mockResolvedValue([workflow]);

        const result = await service.getListByStaff({
            eventId: workflow.eventId!,
        });

        expect(result).toEqual({
            data: [
                {
                    id: workflow.id,
                    eventId: workflow.eventId,
                    name: workflow.name,
                    personTypeId: workflow.personTypeId,
                    isDefault: false,
                    stages: [
                        {
                            id: stage.id,
                            workflowId: stage.workflowId,
                            name: stage.name,
                            kind: stage.kind,
                            position: stage.position,
                            createdAt: stage.createdAt.toISOString(),
                            updatedAt: stage.updatedAt.toISOString(),
                        },
                    ],
                    createdAt: workflow.createdAt.toISOString(),
                    updatedAt: workflow.updatedAt.toISOString(),
                },
            ],
        });
        expect(workflowDomain.getListByStaff).toHaveBeenCalledWith(
            workflow.eventId,
        );
    });

    it('maps getOneById result to DTO', async () => {
        workflowDomain.getOneById.mockResolvedValue(workflow);

        const result = await service.getOneById({ id: workflow.id });

        expect(result.data.id).toBe(workflow.id);
    });

    it('maps create result to DTO', async () => {
        workflowDomain.create.mockResolvedValue(workflow);

        const result = await service.create({
            eventId: workflow.eventId,
            name: 'Participants',
            personTypeId: workflow.personTypeId,
        });

        expect(result.data.name).toBe('Participants');
    });

    it('maps update result to DTO', async () => {
        workflowDomain.update.mockResolvedValue(workflow);

        const result = await service.update(
            { id: workflow.id },
            { name: 'New' },
        );

        expect(result.data.id).toBe(workflow.id);
    });

    it('maps delete result to DTO of deleted entity', async () => {
        workflowDomain.getOneById.mockResolvedValue(workflow);
        workflowDomain.delete.mockResolvedValue(undefined);

        const result = await service.delete({ id: workflow.id });

        expect(result.data.id).toBe(workflow.id);
        expect(workflowDomain.delete).toHaveBeenCalledWith(workflow.id);
    });

    it('maps createStage result to DTO', async () => {
        workflowDomain.createStage.mockResolvedValue(stage);

        const result = await service.createStage({
            workflowId: workflow.id,
            name: 'Intake',
            kind: EnumWorkflowStageKind.intake,
        });

        expect(result.data.name).toBe('Intake');
    });

    it('maps updateStage result to DTO', async () => {
        workflowDomain.updateStage.mockResolvedValue(stage);

        const result = await service.updateStage(
            { stageId: stage.id },
            { name: 'Updated' },
        );

        expect(result.data.id).toBe(stage.id);
    });

    it('maps reorderStages result to DTOs', async () => {
        workflowDomain.reorderStages.mockResolvedValue([stage]);

        const result = await service.reorderStages(
            { id: workflow.id },
            { stageIds: [stage.id] },
        );

        expect(result.data).toHaveLength(1);
    });

    it('maps deleteStage result to DTO', async () => {
        workflowDomain.updateStage.mockResolvedValue(stage);
        workflowDomain.deleteStage.mockResolvedValue(undefined);

        const result = await service.deleteStage({ stageId: stage.id });

        expect(result.data.id).toBe(stage.id);
        expect(workflowDomain.deleteStage).toHaveBeenCalledWith(stage.id);
    });

    it('maps getHistory result to DTOs', async () => {
        workflowDomain.getHistory.mockResolvedValue([transition]);

        const result = await service.getHistory({
            eventPersonId: transition.eventPersonId,
        });

        expect(result.data).toEqual([
            {
                id: transition.id,
                eventPersonId: transition.eventPersonId,
                fromStageId: null,
                toStageId: transition.toStageId,
                actor: 'system',
                reason: null,
                createdAt: transition.createdAt.toISOString(),
            },
        ]);
    });
});
