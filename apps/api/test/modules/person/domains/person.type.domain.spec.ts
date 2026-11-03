import type { DatabaseUtil } from '@common/database/utils/database.util';
import { AppUnknownException } from '@app/exceptions/app.unknown.exception';
import { PersonTypeDomain } from '@modules/person/domains/person.type.domain';
import { PersonTypeArchivedException } from '@modules/person/exceptions/person.type.archived.exception';
import { PersonTypeBuiltinLockedException } from '@modules/person/exceptions/person.type.builtin-locked.exception';
import { PersonTypeNameTakenException } from '@modules/person/exceptions/person.type.name-taken.exception';
import { PersonTypeNotFoundException } from '@modules/person/exceptions/person.type.not-found.exception';
import type { IPersonType } from '@modules/person/interfaces/person.type.interface';
import type { PersonTypeRepository } from '@modules/person/repositories/person.type.repository';

const personType: IPersonType = {
    id: '9a41c1b0-1c9a-4b0d-8d0e-6f2a3b4c5d6e',
    name: 'Speaker',
    position: 8,
    isBuiltin: false,
    archivedAt: null,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
};
const builtInType: IPersonType = {
    ...personType,
    id: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
    name: 'staff',
    isBuiltin: true,
};
const archivedType: IPersonType = {
    ...personType,
    archivedAt: new Date('2026-03-01T00:00:00Z'),
};
const uniqueViolation = { code: '23505' };
const unknownFailure = { code: '42P01' };

describe('PersonTypeDomain', () => {
    const personTypeRepository = {
        findWithPaginationOffsetByStaff: vi.fn(),
        findOneById: vi.fn(),
        create: vi.fn(),
        updateNameById: vi.fn(),
        archiveById: vi.fn(),
    };
    const databaseUtil = { isUniqueViolation: vi.fn() };
    const domain = new PersonTypeDomain(
        personTypeRepository as unknown as PersonTypeRepository,
        databaseUtil as unknown as DatabaseUtil,
    );

    beforeEach(() => {
        vi.resetAllMocks();
        databaseUtil.isUniqueViolation.mockReturnValue(false);
    });

    describe('getOneById', () => {
        it('returns the person type when it exists', async () => {
            personTypeRepository.findOneById.mockResolvedValue(personType);

            await expect(domain.getOneById(personType.id)).resolves.toBe(
                personType,
            );
        });

        it('throws PersonTypeNotFoundException when it is missing', async () => {
            personTypeRepository.findOneById.mockResolvedValue(null);

            await expect(
                domain.getOneById(personType.id),
            ).rejects.toBeInstanceOf(PersonTypeNotFoundException);
        });
    });

    describe('assertUsable', () => {
        it('returns a person type that exists and is not archived', async () => {
            personTypeRepository.findOneById.mockResolvedValue(personType);

            await expect(domain.assertUsable(personType.id)).resolves.toBe(
                personType,
            );
        });

        it('throws PersonTypeNotFoundException when it is missing', async () => {
            personTypeRepository.findOneById.mockResolvedValue(null);

            await expect(
                domain.assertUsable(personType.id),
            ).rejects.toBeInstanceOf(PersonTypeNotFoundException);
        });

        it('throws PersonTypeArchivedException when it is archived', async () => {
            personTypeRepository.findOneById.mockResolvedValue(archivedType);

            await expect(
                domain.assertUsable(archivedType.id),
            ).rejects.toBeInstanceOf(PersonTypeArchivedException);
        });
    });

    describe('create', () => {
        it('creates through the repository', async () => {
            personTypeRepository.create.mockResolvedValue(personType);

            await expect(domain.create({ name: 'Speaker' })).resolves.toBe(
                personType,
            );
            expect(personTypeRepository.create).toHaveBeenCalledWith('Speaker');
        });

        it('throws PersonTypeNameTakenException on a unique violation', async () => {
            personTypeRepository.create.mockRejectedValue(uniqueViolation);
            databaseUtil.isUniqueViolation.mockReturnValue(true);

            await expect(
                domain.create({ name: 'Speaker' }),
            ).rejects.toBeInstanceOf(PersonTypeNameTakenException);
        });

        it('throws AppUnknownException on any other failure', async () => {
            personTypeRepository.create.mockRejectedValue(unknownFailure);

            await expect(
                domain.create({ name: 'Speaker' }),
            ).rejects.toBeInstanceOf(AppUnknownException);
        });
    });

    describe('update', () => {
        it('renames the person type', async () => {
            const renamed = { ...personType, name: 'Talker' };
            personTypeRepository.findOneById.mockResolvedValue(personType);
            personTypeRepository.updateNameById.mockResolvedValue(renamed);

            await expect(
                domain.update(personType.id, { name: 'Talker' }),
            ).resolves.toBe(renamed);
            expect(personTypeRepository.updateNameById).toHaveBeenCalledWith(
                personType.id,
                'Talker',
            );
        });

        it('throws PersonTypeNotFoundException when it is missing', async () => {
            personTypeRepository.findOneById.mockResolvedValue(null);

            await expect(
                domain.update(personType.id, { name: 'Talker' }),
            ).rejects.toBeInstanceOf(PersonTypeNotFoundException);
        });

        it('throws PersonTypeBuiltinLockedException for a built-in type', async () => {
            personTypeRepository.findOneById.mockResolvedValue(builtInType);

            await expect(
                domain.update(builtInType.id, { name: 'Crew' }),
            ).rejects.toBeInstanceOf(PersonTypeBuiltinLockedException);
            expect(personTypeRepository.updateNameById).not.toHaveBeenCalled();
        });

        it('throws PersonTypeArchivedException when it is archived', async () => {
            personTypeRepository.findOneById.mockResolvedValue(archivedType);

            await expect(
                domain.update(archivedType.id, { name: 'Talker' }),
            ).rejects.toBeInstanceOf(PersonTypeArchivedException);
            expect(personTypeRepository.updateNameById).not.toHaveBeenCalled();
        });

        it('throws PersonTypeNameTakenException on a unique violation', async () => {
            personTypeRepository.findOneById.mockResolvedValue(personType);
            personTypeRepository.updateNameById.mockRejectedValue(
                uniqueViolation,
            );
            databaseUtil.isUniqueViolation.mockReturnValue(true);

            await expect(
                domain.update(personType.id, { name: 'staff' }),
            ).rejects.toBeInstanceOf(PersonTypeNameTakenException);
        });

        it('throws PersonTypeNotFoundException when the rename affects no row', async () => {
            personTypeRepository.findOneById.mockResolvedValue(personType);
            personTypeRepository.updateNameById.mockResolvedValue(null);

            await expect(
                domain.update(personType.id, { name: 'Talker' }),
            ).rejects.toBeInstanceOf(PersonTypeNotFoundException);
        });
    });

    describe('archive', () => {
        it('archives a person type that is not built in', async () => {
            const archived = { ...personType, archivedAt: new Date() };
            personTypeRepository.findOneById.mockResolvedValue(personType);
            personTypeRepository.archiveById.mockResolvedValue(archived);

            await expect(domain.archive(personType.id)).resolves.toBe(archived);
            expect(personTypeRepository.archiveById).toHaveBeenCalledWith(
                personType.id,
            );
        });

        it('throws PersonTypeNotFoundException when it is missing', async () => {
            personTypeRepository.findOneById.mockResolvedValue(null);

            await expect(domain.archive(personType.id)).rejects.toBeInstanceOf(
                PersonTypeNotFoundException,
            );
        });

        it('throws PersonTypeBuiltinLockedException for a built-in type', async () => {
            personTypeRepository.findOneById.mockResolvedValue(builtInType);

            await expect(domain.archive(builtInType.id)).rejects.toBeInstanceOf(
                PersonTypeBuiltinLockedException,
            );
            expect(personTypeRepository.archiveById).not.toHaveBeenCalled();
        });

        it('stays idempotent when it is already archived', async () => {
            personTypeRepository.findOneById.mockResolvedValue(archivedType);

            await expect(domain.archive(archivedType.id)).resolves.toBe(
                archivedType,
            );
            expect(personTypeRepository.archiveById).not.toHaveBeenCalled();
        });
    });
});
