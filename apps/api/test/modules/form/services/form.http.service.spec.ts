import type { PaginationService } from '@common/pagination/services/pagination.service';
import type { FormDomain } from '@modules/form/domains/form.domain';
import type { IForm } from '@modules/form/interfaces/form.interface';
import { FormHttpService } from '@modules/form/services/form.http.service';
import { FormUtil } from '@modules/form/utils/form.util';

describe('FormHttpService', () => {
    const formDomain = { getListOffsetByStaff: vi.fn() };
    const paginationService = {
        offset: vi
            .fn()
            .mockReturnValue({ page: 1, pageSize: 20, limit: 20, offset: 0 }),
    };
    const service = new FormHttpService(
        formDomain as unknown as FormDomain,
        new FormUtil(),
        paginationService as unknown as PaginationService,
    );

    it('maps the domain page to response DTOs and keeps the page metadata', async () => {
        const form = {
            id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            name: 'Example',
        } as IForm;
        formDomain.getListOffsetByStaff.mockResolvedValue({
            data: [form],
            total: 1,
            page: 1,
            pageSize: 20,
        });

        const result = await service.getListOffsetByStaff({
            page: 1,
            pageSize: 20,
        });

        expect(result).toEqual({
            data: [{ id: form.id, name: 'Example' }],
            total: 1,
            page: 1,
            pageSize: 20,
        });
    });
});
