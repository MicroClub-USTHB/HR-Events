import { WorkflowDomain } from '@modules/workflow/domains/workflow.domain';
import { WorkflowNotFoundException } from '@modules/workflow/exceptions/workflow.not-found.exception';
import type { IWorkflow } from '@modules/workflow/interfaces/workflow.interface';
import type { WorkflowRepository } from '@modules/workflow/repositories/workflow.repository';

const workflow: IWorkflow = {
    id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
    name: 'Example',
    createdAt: new Date('2026-10-01T00:00:00Z'),
    updatedAt: new Date('2026-10-01T00:00:00Z'),
};

describe('WorkflowDomain', () => {
    const workflowRepository = {
        findWithPaginationOffsetByStaff: vi.fn(),
        findOneById: vi.fn(),
        create: vi.fn(),
    };
    const domain = new WorkflowDomain(
        workflowRepository as unknown as WorkflowRepository,
    );

    beforeEach(() => {
        vi.resetAllMocks();
    });

    it('returns the workflow when it exists', async () => {
        workflowRepository.findOneById.mockResolvedValue(workflow);

        await expect(domain.getOneById(workflow.id)).resolves.toBe(workflow);
    });

    it('throws WorkflowNotFoundException when the workflow is missing', async () => {
        workflowRepository.findOneById.mockResolvedValue(null);

        await expect(domain.getOneById(workflow.id)).rejects.toBeInstanceOf(
            WorkflowNotFoundException,
        );
    });

    it('creates through the repository', async () => {
        workflowRepository.create.mockResolvedValue(workflow);

        await expect(domain.create({ name: 'Example' })).resolves.toBe(
            workflow,
        );
    });
});
