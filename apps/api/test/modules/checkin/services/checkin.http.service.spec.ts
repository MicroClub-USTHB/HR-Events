import type { PaginationService } from '@common/pagination/services/pagination.service';
import type { CheckinDomain } from '@modules/checkin/domains/checkin.domain';
import type { ICheckin } from '@modules/checkin/interfaces/checkin.interface';
import { CheckinHttpService } from '@modules/checkin/services/checkin.http.service';
import { CheckinUtil } from '@modules/checkin/utils/checkin.util';

describe('CheckinHttpService', () => {
    const checkinDomain = { getListOffsetByStaff: vi.fn() };
    const paginationService = {
        offset: vi
            .fn()
            .mockReturnValue({ page: 1, pageSize: 20, limit: 20, offset: 0 }),
    };
    const service = new CheckinHttpService(
        checkinDomain as unknown as CheckinDomain,
        new CheckinUtil(),
        paginationService as unknown as PaginationService,
    );

    it('maps the domain page to response DTOs and keeps the page metadata', async () => {
        const checkin = {
            id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            name: 'Example',
        } as ICheckin;
        checkinDomain.getListOffsetByStaff.mockResolvedValue({
            data: [checkin],
            total: 1,
            page: 1,
            pageSize: 20,
        });

        const result = await service.getListOffsetByStaff({
            page: 1,
            pageSize: 20,
        });

        expect(result).toEqual({
            data: [{ id: checkin.id, name: 'Example' }],
            total: 1,
            page: 1,
            pageSize: 20,
        });
    });
});
