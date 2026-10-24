import { FormDomain } from '@modules/form/domains/form.domain';
import { FormNotFoundException } from '@modules/form/exceptions/form.not-found.exception';
import type { IForm } from '@modules/form/interfaces/form.interface';
import type { FormRepository } from '@modules/form/repositories/form.repository';

const form: IForm = {
    id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
    name: 'Example',
    createdAt: new Date('2026-10-01T00:00:00Z'),
    updatedAt: new Date('2026-10-01T00:00:00Z'),
};

describe('FormDomain', () => {
    const formRepository = {
        findWithPaginationOffsetByStaff: vi.fn(),
        findOneById: vi.fn(),
        create: vi.fn(),
    };
    const domain = new FormDomain(formRepository as unknown as FormRepository);

    beforeEach(() => {
        vi.resetAllMocks();
    });

    it('returns the form when it exists', async () => {
        formRepository.findOneById.mockResolvedValue(form);

        await expect(domain.getOneById(form.id)).resolves.toBe(form);
    });

    it('throws FormNotFoundException when the form is missing', async () => {
        formRepository.findOneById.mockResolvedValue(null);

        await expect(domain.getOneById(form.id)).rejects.toBeInstanceOf(
            FormNotFoundException,
        );
    });

    it('creates through the repository', async () => {
        formRepository.create.mockResolvedValue(form);

        await expect(domain.create({ name: 'Example' })).resolves.toBe(form);
    });
});
