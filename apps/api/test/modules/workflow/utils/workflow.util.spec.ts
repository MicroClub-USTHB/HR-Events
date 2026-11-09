import { WorkflowUtil } from '@modules/workflow/utils/workflow.util';

describe('WorkflowUtil', () => {
    const util = new WorkflowUtil();

    describe('countKinds', () => {
        it('counts occurrences of each stage kind', () => {
            const stages = [
                { kind: 'intake' },
                { kind: 'review' },
                { kind: 'review' },
                { kind: 'accepted' },
            ];

            expect(util.countKinds(stages)).toEqual({
                intake: 1,
                review: 2,
                accepted: 1,
            });
        });
    });

    describe('validateReorder', () => {
        it('returns updated positions for a valid permutation', () => {
            const current = ['id-1', 'id-2', 'id-3'];
            const requested = ['id-3', 'id-1', 'id-2'];

            expect(util.validateReorder(current, requested)).toEqual([
                { id: 'id-3', position: 1 },
                { id: 'id-1', position: 2 },
                { id: 'id-2', position: 3 },
            ]);
        });

        it('returns null when lengths differ', () => {
            expect(
                util.validateReorder(['id-1', 'id-2'], ['id-1']),
            ).toBeNull();
        });

        it('returns null when an unknown ID is provided', () => {
            expect(
                util.validateReorder(['id-1', 'id-2'], ['id-1', 'id-99']),
            ).toBeNull();
        });

        it('returns null when duplicate IDs are provided', () => {
            expect(
                util.validateReorder(['id-1', 'id-2'], ['id-1', 'id-1']),
            ).toBeNull();
        });
    });
});
