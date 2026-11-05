import type { PaginationService } from '@common/pagination/services/pagination.service';
import type { StaffDomain } from '@modules/staff/domains/staff.domain';
import type { IStaff } from '@modules/staff/interfaces/staff.interface';
import { StaffHttpService } from '@modules/staff/services/staff.http.service';
import { StaffUtil } from '@modules/staff/utils/staff.util';

const eventId = 'd3f4b1c5-4e88-4a12-8a58-8e2e04e78a51';
const staff: IStaff = {
    id: '9a1e5c20-1f3b-4c7a-9d61-0b7f6d2e8a11',
    eventId,
    discordId: '412345678901234567',
    department: 'Logistics',
    archivedAt: null,
    createdAt: new Date('2026-10-01T00:00:00.000Z'),
    updatedAt: new Date('2026-10-01T00:00:00.000Z'),
};
const dto = {
    id: staff.id,
    eventId,
    discordId: staff.discordId,
    department: 'Logistics',
    archivedAt: null,
};

describe('StaffHttpService', () => {
    const staffDomain = {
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
    const service = new StaffHttpService(
        staffDomain as unknown as StaffDomain,
        new StaffUtil(),
        paginationService as unknown as PaginationService,
    );

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('maps the page and forwards the filters', async () => {
        staffDomain.getListOffsetByStaff.mockResolvedValue({
            data: [staff],
            total: 1,
            page: 1,
            pageSize: 20,
        });

        const result = await service.getListOffsetByStaff({
            eventId,
            department: 'Logistics',
            search: '4123',
            page: 1,
            pageSize: 20,
        });

        expect(result).toEqual({
            data: [dto],
            total: 1,
            page: 1,
            pageSize: 20,
        });
        expect(staffDomain.getListOffsetByStaff).toHaveBeenCalledWith(
            { page: 1, pageSize: 20, limit: 20, offset: 0 },
            { eventId, department: 'Logistics', search: '4123' },
        );
    });

    it('maps get, create, update and archive through the domain', async () => {
        staffDomain.getOneById.mockResolvedValue(staff);
        staffDomain.create.mockResolvedValue(staff);
        staffDomain.update.mockResolvedValue(staff);
        staffDomain.archive.mockResolvedValue(staff);

        await expect(service.getOneById({ id: staff.id })).resolves.toEqual({
            data: dto,
        });
        await expect(
            service.create({
                eventId,
                discordId: staff.discordId,
                department: 'Logistics',
            }),
        ).resolves.toEqual({ data: dto });
        await expect(
            service.update({ id: staff.id }, { department: 'Logistics' }),
        ).resolves.toEqual({ data: dto });
        await expect(service.archive({ id: staff.id })).resolves.toEqual({
            data: dto,
        });
        expect(staffDomain.update).toHaveBeenCalledWith(staff.id, {
            department: 'Logistics',
        });
    });
});
