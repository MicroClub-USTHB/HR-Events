import type { DatabaseService } from '@common/database/services/database.service';
import { WorkflowRepository } from '@modules/workflow/repositories/workflow.repository';
import { WorkflowStageRepository } from '@modules/workflow/repositories/workflow.stage.repository';
import { StageTransitionRepository } from '@modules/workflow/repositories/workflow.transition.repository';
import { EnumWorkflowStageKind } from '@modules/workflow/enums/workflow.stage-kind.enum';
import { withIsolatedDatabase } from '@testint/support/isolation';

const eventId = 'd3f4b1c5-4e88-4a12-8a58-8e2e04e78a51';
const personTypeId = 'a7c3d1e2-9f40-4b6a-8b19-5c2e8f0a3d64';
const eventPersonId = 'b1c2d3e4-f5a6-4b7c-8d9e-0f1a2b3c4d5e';

describe('Workflow repositories (integration)', () => {
    it('persists a workflow with stages and retrieves them', async () => {
        await withIsolatedDatabase(async database => {
            const workflowRepo = new WorkflowRepository(
                database as DatabaseService,
            );
            const stageRepo = new WorkflowStageRepository(
                database as DatabaseService,
            );

            const workflow = await workflowRepo.create({
                eventId,
                name: 'Participants',
                personTypeId,
                isDefault: false,
            });

            expect(workflow.id).toHaveLength(36);
            expect(workflow.name).toBe('Participants');

            const stage = await stageRepo.create({
                workflowId: workflow.id,
                name: 'Intake',
                kind: EnumWorkflowStageKind.intake,
                position: 1,
            });

            expect(stage.id).toHaveLength(36);
            expect(stage.workflowId).toBe(workflow.id);

            const stages = await stageRepo.findAllByWorkflowId(workflow.id);
            expect(stages).toHaveLength(1);
            expect(stages[0].id).toBe(stage.id);
        });
    });

    it('records a stage transition and queries history', async () => {
        await withIsolatedDatabase(async database => {
            const workflowRepo = new WorkflowRepository(
                database as DatabaseService,
            );
            const stageRepo = new WorkflowStageRepository(
                database as DatabaseService,
            );
            const transitionRepo = new StageTransitionRepository(
                database as DatabaseService,
            );

            const workflow = await workflowRepo.create({
                eventId,
                name: 'Volunteers',
                personTypeId,
                isDefault: false,
            });

            const s1 = await stageRepo.create({
                workflowId: workflow.id,
                name: 'Intake',
                kind: EnumWorkflowStageKind.intake,
                position: 1,
            });

            const s2 = await stageRepo.create({
                workflowId: workflow.id,
                name: 'Review',
                kind: EnumWorkflowStageKind.review,
                position: 2,
            });

            const transition = await transitionRepo.create({
                eventPersonId,
                fromStageId: s1.id,
                toStageId: s2.id,
                actor: '123456789012345678',
                reason: 'Screened',
            });

            expect(transition.id).toHaveLength(36);

            const history =
                await transitionRepo.findAllByEventPersonId(eventPersonId);
            expect(history).toHaveLength(1);
            expect(history[0].toStageId).toBe(s2.id);
            expect(history[0].actor).toBe('123456789012345678');
        });
    });

    it('cascades stage deletion when a workflow is deleted', async () => {
        await withIsolatedDatabase(async database => {
            const workflowRepo = new WorkflowRepository(
                database as DatabaseService,
            );
            const stageRepo = new WorkflowStageRepository(
                database as DatabaseService,
            );

            const workflow = await workflowRepo.create({
                eventId,
                name: 'Temporary',
                personTypeId,
                isDefault: false,
            });

            await stageRepo.create({
                workflowId: workflow.id,
                name: 'Intake',
                kind: EnumWorkflowStageKind.intake,
                position: 1,
            });

            await workflowRepo.deleteById(workflow.id);

            const stages = await stageRepo.findAllByWorkflowId(workflow.id);
            expect(stages).toHaveLength(0);
        });
    });

    it('swaps stage positions without breaking the position unique index', async () => {
        await withIsolatedDatabase(async database => {
            const workflowRepo = new WorkflowRepository(
                database as DatabaseService,
            );
            const stageRepo = new WorkflowStageRepository(
                database as DatabaseService,
            );

            const workflow = await workflowRepo.create({
                eventId,
                name: 'Reorder',
                personTypeId,
                isDefault: false,
            });
            const [first, second, third] = await Promise.all(
                [1, 2, 3].map(position =>
                    stageRepo.create({
                        workflowId: workflow.id,
                        name: `Stage ${position}`,
                        kind: EnumWorkflowStageKind.checkpoint,
                        position,
                    }),
                ),
            );

            await database.withTransaction(tx =>
                stageRepo.reorderInTx(tx, [
                    { id: third.id, position: 1 },
                    { id: first.id, position: 2 },
                    { id: second.id, position: 3 },
                ]),
            );

            const stages = await stageRepo.findAllByWorkflowId(workflow.id);
            expect(stages.map(s => s.id)).toEqual([
                third.id,
                first.id,
                second.id,
            ]);
        });
    });
});
