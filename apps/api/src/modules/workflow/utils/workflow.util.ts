import { Injectable } from '@nestjs/common';

@Injectable()
export class WorkflowUtil {
    countKinds(stages: Array<{ kind: string }>): Record<string, number> {
        const counts: Record<string, number> = {};
        for (const stage of stages) {
            counts[stage.kind] = (counts[stage.kind] ?? 0) + 1;
        }

        return counts;
    }

    validateReorder(
        currentStageIds: string[],
        newStageIds: string[],
    ): { id: string; position: number }[] | null {
        if (currentStageIds.length !== newStageIds.length) {
            return null;
        }
        const currentSet = new Set(currentStageIds);
        const seen = new Set<string>();
        for (const id of newStageIds) {
            if (!currentSet.has(id) || seen.has(id)) {
                return null;
            }
            seen.add(id);
        }

        return newStageIds.map((id, index) => ({
            id,
            position: index + 1,
        }));
    }
}
