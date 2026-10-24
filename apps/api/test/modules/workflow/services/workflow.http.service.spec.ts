import type { PaginationService } from '@common/pagination/services/pagination.service';
import type { WorkflowDomain } from '@modules/workflow/domains/workflow.domain';
import type { IWorkflow } from '@modules/workflow/interfaces/workflow.interface';
import { WorkflowHttpService } from '@modules/workflow/services/workflow.http.service';
import { WorkflowUtil } from '@modules/workflow/utils/workflow.util';

describe('WorkflowHttpService', () => {
    const workflowDomain = { getListOffsetByStaff: vi.fn() };
    const paginationService = {
        offset: vi
            .fn()
            .mockReturnValue({ page: 1, pageSize: 20, limit: 20, offset: 0 }),
    };
    const service = new WorkflowHttpService(
        workflowDomain as unknown as WorkflowDomain,
        new WorkflowUtil(),
        paginationService as unknown as PaginationService,
    );

    it('maps the domain page to response DTOs and keeps the page metadata', async () => {
        const workflow = {
            id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            name: 'Example',
        } as IWorkflow;
        workflowDomain.getListOffsetByStaff.mockResolvedValue({
            data: [workflow],
            total: 1,
            page: 1,
            pageSize: 20,
        });

        const result = await service.getListOffsetByStaff({
            page: 1,
            pageSize: 20,
        });

        expect(result).toEqual({
            data: [{ id: workflow.id, name: 'Example' }],
            total: 1,
            page: 1,
            pageSize: 20,
        });
    });
});
