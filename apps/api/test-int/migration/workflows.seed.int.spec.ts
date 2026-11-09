import { seedPersonTypes } from '@migration/person-types.util';
import { seedWorkflows } from '@migration/workflows.util';
import { workflowTable } from '@modules/workflow/tables/workflow.table';
import { workflowStageTable } from '@modules/workflow/tables/workflow.stage.table';
import { withIsolatedDatabase } from '@testint/support/isolation';

describe('workflows seed', () => {
    it('seeds default workflows and their stages for all person types', async () => {
        await withIsolatedDatabase(async database => {
            await seedPersonTypes(database.client);
            await seedWorkflows(database.client);

            const workflows = await database.client
                .select()
                .from(workflowTable);

            expect(workflows).toHaveLength(7);
            expect(
                workflows.every(w => w.isDefault && w.eventId === null),
            ).toBe(true);

            const stages = await database.client
                .select()
                .from(workflowStageTable);

            expect(stages).toHaveLength(27);
        });
    });

    it('running the seed twice is idempotent', async () => {
        await withIsolatedDatabase(async database => {
            await seedPersonTypes(database.client);
            await seedWorkflows(database.client);
            const firstWorkflows = await database.client
                .select()
                .from(workflowTable);
            const firstStages = await database.client
                .select()
                .from(workflowStageTable);

            await seedWorkflows(database.client);
            const secondWorkflows = await database.client
                .select()
                .from(workflowTable);
            const secondStages = await database.client
                .select()
                .from(workflowStageTable);

            expect(secondWorkflows).toEqual(firstWorkflows);
            expect(secondStages).toEqual(firstStages);
        });
    });
});
