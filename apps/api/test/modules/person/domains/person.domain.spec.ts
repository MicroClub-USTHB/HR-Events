import { PersonDomain } from '@modules/person/domains/person.domain';
import { PersonNotFoundException } from '@modules/person/exceptions/person.not-found.exception';
import type { IPerson } from '@modules/person/interfaces/person.interface';
import type { PersonRepository } from '@modules/person/repositories/person.repository';

const person: IPerson = {
    id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
    name: 'Example',
    createdAt: new Date('2026-10-01T00:00:00Z'),
    updatedAt: new Date('2026-10-01T00:00:00Z'),
};

describe('PersonDomain', () => {
    const personRepository = {
        findWithPaginationOffsetByStaff: vi.fn(),
        findOneById: vi.fn(),
        create: vi.fn(),
    };
    const domain = new PersonDomain(
        personRepository as unknown as PersonRepository,
    );

    beforeEach(() => {
        vi.resetAllMocks();
    });

    it('returns the person when it exists', async () => {
        personRepository.findOneById.mockResolvedValue(person);

        await expect(domain.getOneById(person.id)).resolves.toBe(person);
    });

    it('throws PersonNotFoundException when the person is missing', async () => {
        personRepository.findOneById.mockResolvedValue(null);

        await expect(domain.getOneById(person.id)).rejects.toBeInstanceOf(
            PersonNotFoundException,
        );
    });

    it('creates through the repository', async () => {
        personRepository.create.mockResolvedValue(person);

        await expect(domain.create({ name: 'Example' })).resolves.toBe(person);
    });
});
