import type { CheckinScanRequestDto } from '@modules/checkin/dtos/request/checkin.scan.request.dto';
import type { CheckinStaffListRequestDto } from '@modules/checkin/dtos/request/checkin.staff-list.request.dto';
import type { CheckinDomain } from '@modules/checkin/domains/checkin.domain';
import type {
    ICheckinAttendance,
    ICheckinScanOutcome,
} from '@modules/checkin/interfaces/checkin.interface';
import { CheckinHttpService } from '@modules/checkin/services/checkin.http.service';
import { CheckinUtil } from '@modules/checkin/utils/checkin.util';

const profile = {
    name: 'Sara B.',
    type: 'participant',
    team: 'Les Codeurs',
};

describe('CheckinHttpService', () => {
    const checkinDomain = {
        scan: vi.fn(),
        reissue: vi.fn(),
        getCode: vi.fn(),
        getListOffsetByStaff: vi.fn(),
    };
    const paginationService = {
        offset: vi.fn(query => ({
            page: query.page,
            pageSize: query.pageSize,
            limit: query.pageSize,
            offset: (query.page - 1) * query.pageSize,
        })),
    };
    const service = new CheckinHttpService(
        checkinDomain as unknown as CheckinDomain,
        new CheckinUtil(),
        paginationService as never,
    );

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('maps a scan outcome to the wire shape', async () => {
        const outcome: ICheckinScanOutcome = {
            result: 'checked_in',
            checkedInAt: new Date('2026-12-05T08:41:12Z'),
            person: profile,
        };
        checkinDomain.scan.mockResolvedValue(outcome);
        const dto: CheckinScanRequestDto = {
            token: 'token',
            eventId: 'e1',
        };

        await expect(service.scan(dto, 'scanner-1')).resolves.toEqual({
            data: {
                result: 'checked_in',
                alreadyCheckedIn: false,
                checkedInAt: '2026-12-05T08:41:12.000Z',
                person: profile,
            },
        });
        expect(checkinDomain.scan).toHaveBeenCalledWith(dto, 'scanner-1');
    });

    it('flags a repeat scan on the wire', async () => {
        checkinDomain.scan.mockResolvedValue({
            result: 'already_checked_in',
            checkedInAt: new Date('2026-12-05T08:41:12Z'),
            person: profile,
        } satisfies ICheckinScanOutcome);

        await expect(
            service.scan({ token: 'token', eventId: 'e1' }, 'scanner-1'),
        ).resolves.toEqual({
            data: {
                result: 'already_checked_in',
                alreadyCheckedIn: true,
                checkedInAt: '2026-12-05T08:41:12.000Z',
                person: profile,
            },
        });
    });

    it('lists the attendance of an event as DTOs with pagination kept', async () => {
        const attendance: ICheckinAttendance = {
            id: 'a1',
            eventPersonId: 'ep1',
            eventId: 'e1',
            issuedAt: new Date('2026-12-02T00:00:00Z'),
            checkedInAt: new Date('2026-12-05T08:41:12Z'),
            checkedInBy: 'scanner-1',
            person: profile,
        };
        checkinDomain.getListOffsetByStaff.mockResolvedValue({
            data: [attendance],
            total: 1,
            page: 2,
            pageSize: 20,
        });
        const query: CheckinStaffListRequestDto = {
            eventId: 'e1',
            page: 2,
            pageSize: 20,
        };

        await expect(service.getListOffsetByStaff(query)).resolves.toEqual({
            data: [
                {
                    id: 'a1',
                    eventPersonId: 'ep1',
                    eventId: 'e1',
                    issuedAt: '2026-12-02T00:00:00.000Z',
                    checkedInAt: '2026-12-05T08:41:12.000Z',
                    checkedInBy: 'scanner-1',
                    person: profile,
                },
            ],
            total: 1,
            page: 2,
            pageSize: 20,
        });
        expect(checkinDomain.getListOffsetByStaff).toHaveBeenCalledWith(
            { page: 2, pageSize: 20, limit: 20, offset: 20 },
            'e1',
        );
    });

    it('maps a reissue to the wire shape', async () => {
        checkinDomain.reissue.mockResolvedValue({
            token: 'fresh',
            issuedAt: new Date('2026-12-04T01:00:00Z'),
            qr: 'data:image/png;base64,qr',
        });

        await expect(
            service.reissue({ eventPersonId: 'ep1' }),
        ).resolves.toEqual({
            data: {
                token: 'fresh',
                issuedAt: '2026-12-04T01:00:00.000Z',
                qr: 'data:image/png;base64,qr',
            },
        });
    });

    it('maps the current code to the wire shape', async () => {
        checkinDomain.getCode.mockResolvedValue({
            token: 'active-token',
            issuedAt: new Date('2026-12-02T00:00:00Z'),
            qr: 'data:image/png;base64,qr',
        });

        await expect(
            service.getCode({ eventPersonId: 'ep1' }),
        ).resolves.toEqual({
            data: {
                token: 'active-token',
                issuedAt: '2026-12-02T00:00:00.000Z',
                qr: 'data:image/png;base64,qr',
            },
        });
        expect(checkinDomain.getCode).toHaveBeenCalledWith('ep1');
    });
});
