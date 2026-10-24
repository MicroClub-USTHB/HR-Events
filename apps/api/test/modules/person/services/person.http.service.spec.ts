import type { PaginationService } from '@common/pagination/services/pagination.service';
import type { PersonDomain } from '@modules/person/domains/person.domain';
import type { IPerson } from '@modules/person/interfaces/person.interface';
import { PersonHttpService } from '@modules/person/services/person.http.service';
import { PersonUtil } from '@modules/person/utils/person.util';

describe('PersonHttpService', () => {
    const personDomain = { getListOffsetByStaff: vi.fn() };
    const paginationService = {
        offset: vi
            .fn()
            .mockReturnValue({ page: 1, pageSize: 20, limit: 20, offset: 0 }),
    };
    const service = new PersonHttpService(
        personDomain as unknown as PersonDomain,
        new PersonUtil(),
        paginationService as unknown as PaginationService,
    );

    it('maps the domain page to response DTOs and keeps the page metadata', async () => {
        const person = {
            id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            name: 'Example',
        } as IPerson;
        personDomain.getListOffsetByStaff.mockResolvedValue({
            data: [person],
            total: 1,
            page: 1,
            pageSize: 20,
        });

        const result = await service.getListOffsetByStaff({
            page: 1,
            pageSize: 20,
        });

        expect(result).toEqual({
            data: [{ id: person.id, name: 'Example' }],
            total: 1,
            page: 1,
            pageSize: 20,
        });
    });
});
