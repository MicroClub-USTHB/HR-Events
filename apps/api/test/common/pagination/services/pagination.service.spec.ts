import { PaginationService } from '@common/pagination/services/pagination.service';

describe('PaginationService', () => {
    const service = new PaginationService();

    it('derives limit and offset from page and pageSize', () => {
        expect(service.offset({ page: 3, pageSize: 20 })).toEqual({
            page: 3,
            pageSize: 20,
            limit: 20,
            offset: 40,
        });
    });

    it('builds the paginated response envelope', () => {
        expect(
            service.toResponse(['a'], 41, { page: 1, pageSize: 20 }),
        ).toEqual({
            data: ['a'],
            total: 41,
            page: 1,
            pageSize: 20,
        });
    });
});
