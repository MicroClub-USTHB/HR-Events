import type { PaginationService } from '@common/pagination/services/pagination.service';
import type { PersonTypeDomain } from '@modules/person/domains/person.type.domain';
import type { IPersonType } from '@modules/person/interfaces/person.type.interface';
import { PersonTypeHttpService } from '@modules/person/services/person.type.http.service';
import { PersonTypeUtil } from '@modules/person/utils/person.type.util';

const personType: IPersonType = {
    id: '9a41c1b0-1c9a-4b0d-8d0e-6f2a3b4c5d6e',
    name: 'Speaker',
    position: 8,
    isBuiltin: false,
    archivedAt: null,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
};
const mapped = {
    id: personType.id,
    name: 'Speaker',
    isBuiltin: false,
    archivedAt: null,
};

describe('PersonTypeHttpService', () => {
    const personTypeDomain = {
        getListOffsetByStaff: vi.fn(),
        getOneById: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        archive: vi.fn(),
    };
    const paginationService = {
        offset: vi
            .fn()
            .mockReturnValue({ page: 1, pageSize: 20, limit: 20, offset: 0 }),
    };
    const service = new PersonTypeHttpService(
        personTypeDomain as unknown as PersonTypeDomain,
        new PersonTypeUtil(),
        paginationService as unknown as PaginationService,
    );

    it('maps the domain page to response DTOs and keeps the page metadata', async () => {
        personTypeDomain.getListOffsetByStaff.mockResolvedValue({
            data: [personType],
            total: 1,
            page: 1,
            pageSize: 20,
        });

        const result = await service.getListOffsetByStaff({
            page: 1,
            pageSize: 20,
        });

        expect(result).toEqual({
            data: [mapped],
            total: 1,
            page: 1,
            pageSize: 20,
        });
        expect(paginationService.offset).toHaveBeenCalledWith({
            page: 1,
            pageSize: 20,
        });
    });

    it('maps a single person type for getOneById', async () => {
        personTypeDomain.getOneById.mockResolvedValue(personType);

        const result = await service.getOneById({ id: personType.id });

        expect(result).toEqual({ data: mapped });
    });

    it('maps a created person type', async () => {
        personTypeDomain.create.mockResolvedValue(personType);

        const result = await service.create({ name: 'Speaker' });

        expect(result).toEqual({ data: mapped });
    });
});
