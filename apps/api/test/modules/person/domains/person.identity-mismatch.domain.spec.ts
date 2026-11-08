import { Logger } from '@nestjs/common';
import { PersonIdentityMismatchDomain } from '@modules/person/domains/person.identity-mismatch.domain';
import { PersonIdentityMismatchAlreadyResolvedException } from '@modules/person/exceptions/person.identity-mismatch.already-resolved.exception';
import { PersonIdentityMismatchNotFoundException } from '@modules/person/exceptions/person.identity-mismatch.not-found.exception';
import type { IPersonIdentityMismatch } from '@modules/person/interfaces/person.identity-mismatch.interface';
import type { PersonIdentityMismatchRepository } from '@modules/person/repositories/person.identity-mismatch.repository';

const id = '8d0f7a52-6a1b-4a34-9d4b-3c2a1b0f9e8d';
const keptPersonId = '55e03c03-3f33-4f6b-9a4e-1b2c3d4e5f60';
const otherPersonId = '61f04d14-4c44-4a7c-8b5f-2c3d4e5f6a71';
const eventId = 'd3f4b1c5-4e88-4a12-8a58-8e2e04e78a51';

function buildMismatch(
    overrides: Partial<IPersonIdentityMismatch> = {},
): IPersonIdentityMismatch {
    return {
        id,
        keptPersonId,
        otherPersonId,
        eventId,
        source: 'submission',
        firstSeenAt: new Date('2026-11-08T09:00:00.000Z'),
        lastSeenAt: new Date('2026-11-08T09:00:00.000Z'),
        resolvedAt: null,
        resolvedBy: null,
        dismissed: false,
        ...overrides,
    };
}

describe('PersonIdentityMismatchDomain', () => {
    const repository = {
        record: vi.fn(),
        findWithPaginationOffsetByStaff: vi.fn(),
        findOneById: vi.fn(),
        resolveById: vi.fn(),
    };
    const domain = new PersonIdentityMismatchDomain(
        repository as unknown as PersonIdentityMismatchRepository,
    );
    const errorSpy = vi.spyOn(Logger.prototype, 'error');

    beforeEach(() => {
        vi.resetAllMocks();
        errorSpy.mockImplementation(() => undefined);
    });

    describe('record', () => {
        it('records the pair through the repository', async () => {
            const input = {
                keptPersonId,
                otherPersonId,
                eventId,
                source: 'direct_add' as const,
            };
            repository.record.mockResolvedValue(buildMismatch());

            await domain.record(input);

            expect(repository.record).toHaveBeenCalledWith(input);
        });

        it('never throws and logs ids only when the repository fails', async () => {
            repository.record.mockRejectedValue(new Error('boom aya@club.dz'));

            await expect(
                domain.record({
                    keptPersonId,
                    otherPersonId,
                    eventId: null,
                    source: null,
                }),
            ).resolves.toBeUndefined();

            const message = String(errorSpy.mock.calls[0]?.[0]);
            expect(message).toContain(keptPersonId);
            expect(message).toContain(otherPersonId);
            expect(message).not.toContain('aya@club.dz');
        });
    });

    describe('resolve', () => {
        it('returns the resolved mismatch', async () => {
            const resolved = buildMismatch({
                resolvedAt: new Date('2026-11-08T10:00:00.000Z'),
                resolvedBy: '412345678901234567',
            });
            repository.resolveById.mockResolvedValue(resolved);

            await expect(
                domain.resolve(id, '412345678901234567'),
            ).resolves.toBe(resolved);
            expect(repository.resolveById).toHaveBeenCalledWith(
                id,
                '412345678901234567',
                false,
            );
        });

        it('dismisses through the same conditional update', async () => {
            const dismissed = buildMismatch({
                resolvedAt: new Date('2026-11-08T10:00:00.000Z'),
                resolvedBy: '412345678901234567',
                dismissed: true,
            });
            repository.resolveById.mockResolvedValue(dismissed);

            await expect(
                domain.resolve(id, '412345678901234567', true),
            ).resolves.toBe(dismissed);
            expect(repository.resolveById).toHaveBeenCalledWith(
                id,
                '412345678901234567',
                true,
            );
        });

        it('throws not found when the mismatch does not exist', async () => {
            repository.resolveById.mockResolvedValue(null);
            repository.findOneById.mockResolvedValue(null);

            await expect(domain.resolve(id, 'x')).rejects.toBeInstanceOf(
                PersonIdentityMismatchNotFoundException,
            );
        });

        it('throws already resolved when it exists but was resolved', async () => {
            repository.resolveById.mockResolvedValue(null);
            repository.findOneById.mockResolvedValue(
                buildMismatch({ resolvedAt: new Date() }),
            );

            await expect(domain.resolve(id, 'x')).rejects.toBeInstanceOf(
                PersonIdentityMismatchAlreadyResolvedException,
            );
        });
    });
});
