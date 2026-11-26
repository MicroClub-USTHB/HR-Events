import type { IDatabaseClient } from '@common/database/interfaces/database.interface';
import { personTypeTable } from '@modules/person/tables/person.type.table';
import { workflowTable } from '@modules/workflow/tables/workflow.table';
import { workflowStageTable } from '@modules/workflow/tables/workflow.stage.table';
import { EnumWorkflowStageKind } from '@modules/workflow/enums/workflow.stage-kind.enum';

interface ISeedStageDef {
    name: string;
    kind: EnumWorkflowStageKind;
    position: number;
}

const BuiltinStages: ISeedStageDef[] = [
    { name: 'Intake', kind: EnumWorkflowStageKind.intake, position: 1 },
    { name: 'Review', kind: EnumWorkflowStageKind.review, position: 2 },
    { name: 'Accepted', kind: EnumWorkflowStageKind.accepted, position: 3 },
    { name: 'Waitlisted', kind: EnumWorkflowStageKind.waitlisted, position: 4 },
    { name: 'Rejected', kind: EnumWorkflowStageKind.rejected, position: 5 },
    { name: 'Attended', kind: EnumWorkflowStageKind.attended, position: 6 },
];

const GeneralStages: ISeedStageDef[] = [
    { name: 'Intake', kind: EnumWorkflowStageKind.intake, position: 1 },
    { name: 'Accepted', kind: EnumWorkflowStageKind.accepted, position: 2 },
    { name: 'Attended', kind: EnumWorkflowStageKind.attended, position: 3 },
];

function capitalize(value: string): string {
    return value.charAt(0).toUpperCase() + value.slice(1);
}

/**
 * Seeds provisional default workflows for every seeded person type.
 * Leaves existing default workflows untouched.
 */
export async function seedWorkflows(database: IDatabaseClient): Promise<void> {
    const personTypes = await database.select().from(personTypeTable);
    const existingWorkflows = await database.select().from(workflowTable);

    const existingDefaultTypeIds = new Set(
        existingWorkflows
            .filter(w => w.eventId === null && w.isDefault)
            .map(w => w.personTypeId),
    );

    for (const pType of personTypes) {
        if (existingDefaultTypeIds.has(pType.id)) {
            continue;
        }

        const workflowRows = await database
            .insert(workflowTable)
            .values({
                eventId: null,
                name: `Default ${capitalize(pType.name)}`,
                personTypeId: pType.id,
                isDefault: true,
            })
            .returning();

        const createdWf = workflowRows[0];
        if (!createdWf) {
            continue;
        }

        const stagesToInsert = pType.isBuiltin ? BuiltinStages : GeneralStages;
        await database.insert(workflowStageTable).values(
            stagesToInsert.map(stage => ({
                workflowId: createdWf.id,
                name: stage.name,
                kind: stage.kind,
                position: stage.position,
            })),
        );
    }
}
