import { PaginationService } from '@common/pagination/services/pagination.service';
import type { PersonIdentityMismatchDomain } from '@modules/person/domains/person.identity-mismatch.domain';
import type {
    IPersonIdentityMismatch,
    IPersonIdentityMismatchDetail,
} from '@modules/person/interfaces/person.identity-mismatch.interface';
import { PersonIdentityMismatchHttpService } from '@modules/person/services/person.identity-mismatch.http.service';
import { PersonUtil } from '@modules/person/utils/person.util';

const id = '8d0f7a52-6a1b-4a34-9d4b-3c2a1b0f9e8d';
const keptPersonId = '55e03c03-3f33-4f6b-9a4e-1b2c3d4e5f60';
const otherPersonId = '61f04d14-4c44-4a7c-8b5f-2c3d4e5f6a71';
const eventId = 'd3f4b1c5-4e88-4a12-8a58-8e2e04e78a51';
const seen = new Date('2026-11-08T09:00:00.000Z');

const row: IPersonIdentityMismatch = {
    id,
    keptPersonId,
    otherPersonId,
    eventId,
    source: 'submission',
    firstSeenAt: seen,
    lastSeenAt: seen,
    resolvedAt: null,
    resolvedBy: null,
    dismissed: false,
};
const person = (personId: string, email: string) => ({
    personId,
    eventPersonId: null,
    name: 'Aya',
    email,
    discordId: null,
    organization: null,
});

describe('PersonIdentityMismatchHttpService', () => {
    const domain = { getListOffsetByStaff: vi.fn(), resolve: vi.fn() };
    const service = new PersonIdentityMismatchHttpService(
        domain as unknown as PersonIdentityMismatchDomain,
        new PersonUtil(),
        new PaginationService(),
    );

    beforeEach(() => vi.resetAllMocks());

    it('lists mismatches with ISO dates and both persons', async () => {
        const detail: IPersonIdentityMismatchDetail = {
            ...row,
            keptPerson: person(keptPersonId, 'a@club.dz'),
            otherPerson: person(otherPersonId, 'b@club.dz'),
        };
        domain.getListOffsetByStaff.mockResolvedValue({
            data: [detail],
            total: 1,
            page: 1,
            pageSize: 20,
        });

        const result = await service.getListOffsetByStaff({
            eventId,
            resolved: false,
            page: 1,
            pageSize: 20,
        });

        expect(domain.getListOffsetByStaff).toHaveBeenCalledWith(
            expect.objectContaining({ limit: 20, offset: 0 }),
            { eventId, resolved: false },
        );
        expect(result.data[0]).toEqual({
            id,
            eventId,
            source: 'submission',
            firstSeenAt: seen.toISOString(),
            lastSeenAt: seen.toISOString(),
            resolvedAt: null,
            resolvedBy: null,
            dismissed: false,
            keptPerson: detail.keptPerson,
            otherPerson: detail.otherPerson,
        });
        expect(result.total).toBe(1);
    });

    it('answers the resolved shape of the contract', async () => {
        const resolvedAt = new Date('2026-11-08T10:00:00.000Z');
        domain.resolve.mockResolvedValue({
            ...row,
            resolvedAt,
            resolvedBy: '412345678901234567',
        });

        await expect(
            service.resolve({ id }, '412345678901234567'),
        ).resolves.toEqual({
            data: {
                id,
                keptPersonId,
                otherPersonId,
                eventId,
                resolvedAt: resolvedAt.toISOString(),
                resolvedBy: '412345678901234567',
                dismissed: false,
            },
        });
        expect(domain.resolve).toHaveBeenCalledWith(id, '412345678901234567');
    });

    it('dismisses through the domain resolve', async () => {
        domain.resolve.mockResolvedValue({
            ...row,
            resolvedAt: seen,
            resolvedBy: '412345678901234567',
            dismissed: true,
        });

        const result = await service.dismiss({ id }, '412345678901234567');

        expect(result.data.dismissed).toBe(true);
        expect(domain.resolve).toHaveBeenCalledWith(
            id,
            '412345678901234567',
            true,
        );
    });
});
