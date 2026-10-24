import type { IWorkflow } from '@modules/workflow/interfaces/workflow.interface';
import { WorkflowUtil } from '@modules/workflow/utils/workflow.util';

describe('WorkflowUtil', () => {
    it('maps a row to its wire DTO', () => {
        const workflow = {
            id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            name: 'Example',
        } as IWorkflow;

        expect(new WorkflowUtil().mapDto(workflow)).toEqual({
            id: workflow.id,
            name: 'Example',
        });
    });
});
