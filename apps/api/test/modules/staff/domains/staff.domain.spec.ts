import { AppUnknownException } from '@app/exceptions/app.unknown.exception';
import type { DatabaseUtil } from '@common/database/utils/database.util';
import { McidResponseException } from '@common/mcid/exceptions/mcid.response.exception';
import { McidUnavailableException } from '@common/mcid/exceptions/mcid.unavailable.exception';
import type { McidMemberService } from '@common/mcid/services/mcid.member.service';
import type { EventDomain } from '@modules/event/domains/event.domain';
import { EventArchivedException } from '@modules/event/exceptions/event.archived.exception';
import { EventNotFoundException } from '@modules/event/exceptions/event.not-found.exception';
import type { IEvent } from '@modules/event/interfaces/event.interface';
import { StaffDomain } from '@modules/staff/domains/staff.domain';
import { StaffAlreadyOnStaffException } from '@modules/staff/exceptions/staff.already-on-staff.exception';
import { StaffArchivedException } from '@modules/staff/exceptions/staff.archived.exception';
import { StaffMemberRequiredException } from '@modules/staff/exceptions/staff.member-required.exception';
import { StaffNotFoundException } from '@modules/staff/exceptions/staff.not-found.exception';
import type { IStaff } from '@modules/staff/interfaces/staff.interface';
import type { StaffRepository } from '@modules/staff/repositories/staff.repository';

const eventId = 'd3f4b1c5-4e88-4a12-8a58-8e2e04e78a51';
const discordId = '412345678901234567';
const archivedAt = new Date('2026-10-20T00:00:00.000Z');

function buildStaff(overrides: Partial<IStaff> = {}): IStaff {
    return {
        id: '9a1e5c20-1f3b-4c7a-9d61-0b7f6d2e8a11',
        eventId,
        discordId,
        department: 'Logistics',
        archivedAt: null,
        createdAt: new Date('2026-10-01T00:00:00.000Z'),
        updatedAt: new Date('2026-10-01T00:00:00.000Z'),
        ...overrides,
    };
}

function buildEvent(overrides: Partial<IEvent> = {}): IEvent {
    return {
        id: eventId,
        name: 'Launch',
        startsAt: new Date('2026-11-01T09:00:00.000Z'),
        endsAt: new Date('2026-11-02T18:00:00.000Z'),
        location: 'campus',
        description: '',
        phaseId: null,
        createdBy: null,
        archivedAt: null,
        createdAt: new Date('2026-10-01T00:00:00.000Z'),
        updatedAt: new Date('2026-10-01T00:00:00.000Z'),
        ...overrides,
    };
}

describe('StaffDomain', () => {
    const staffRepository = {
        findWithPaginationOffsetByStaff: vi.fn(),
        findOneById: vi.fn(),
        create: vi.fn(),
        updateById: vi.fn(),
        archiveById: vi.fn(),
    };
    const eventDomain = { getOneById: vi.fn() };
    const mcidMemberService = { getMember: vi.fn() };
    const databaseUtil = { isUniqueViolation: vi.fn() };
    const domain = new StaffDomain(
        staffRepository as unknown as StaffRepository,
        eventDomain as unknown as EventDomain,
        mcidMemberService as unknown as McidMemberService,
        databaseUtil as unknown as DatabaseUtil,
    );
    const body = { eventId, discordId, department: 'Logistics' };

    beforeEach(() => {
        vi.resetAllMocks();
    });

    it('passes the list options to the repository', async () => {
        const page = { data: [], total: 0, page: 1, pageSize: 20 };
        staffRepository.findWithPaginationOffsetByStaff.mockResolvedValue(page);
        const params = { page: 1, pageSize: 20, limit: 20, offset: 0 };

        await expect(
            domain.getListOffsetByStaff(params, {
                eventId,
                department: 'Design',
            }),
        ).resolves.toBe(page);
        expect(
            staffRepository.findWithPaginationOffsetByStaff,
        ).toHaveBeenCalledWith(params, { eventId, department: 'Design' });
    });

    it('returns an empty page for an event with no staff', async () => {
        staffRepository.findWithPaginationOffsetByStaff.mockResolvedValue({
            data: [],
            total: 0,
            page: 1,
            pageSize: 20,
        });

        const result = await domain.getListOffsetByStaff(
            { page: 1, pageSize: 20, limit: 20, offset: 0 },
            { eventId },
        );

        expect(result.data).toEqual([]);
    });

    it('throws StaffNotFoundException when the record is missing', async () => {
        staffRepository.findOneById.mockResolvedValue(null);

        await expect(domain.getOneById('missing')).rejects.toBeInstanceOf(
            StaffNotFoundException,
        );
    });

    it('creates the record after the event and membership checks', async () => {
        const staff = buildStaff();
        eventDomain.getOneById.mockResolvedValue(buildEvent());
        mcidMemberService.getMember.mockResolvedValue({ isClubMember: true });
        staffRepository.create.mockResolvedValue(staff);

        await expect(domain.create(body)).resolves.toBe(staff);
        expect(mcidMemberService.getMember).toHaveBeenCalledWith(discordId);
        expect(staffRepository.create).toHaveBeenCalledWith(body);
    });

    it('lets the EventDomain reject a missing event', async () => {
        eventDomain.getOneById.mockRejectedValue(new EventNotFoundException());

        await expect(domain.create(body)).rejects.toBeInstanceOf(
            EventNotFoundException,
        );
        expect(mcidMemberService.getMember).not.toHaveBeenCalled();
    });

    it('throws EventArchivedException when the event is archived', async () => {
        eventDomain.getOneById.mockResolvedValue(buildEvent({ archivedAt }));

        await expect(domain.create(body)).rejects.toBeInstanceOf(
            EventArchivedException,
        );
        expect(staffRepository.create).not.toHaveBeenCalled();
    });

    it('refuses a Discord ID that is not a club member', async () => {
        eventDomain.getOneById.mockResolvedValue(buildEvent());
        mcidMemberService.getMember.mockResolvedValue({ isClubMember: false });

        await expect(domain.create(body)).rejects.toBeInstanceOf(
            StaffMemberRequiredException,
        );
        expect(staffRepository.create).not.toHaveBeenCalled();
    });

    it('refuses a Discord ID MCID does not know (404)', async () => {
        eventDomain.getOneById.mockResolvedValue(buildEvent());
        mcidMemberService.getMember.mockRejectedValue(
            new McidResponseException(404),
        );

        await expect(domain.create(body)).rejects.toBeInstanceOf(
            StaffMemberRequiredException,
        );
        expect(staffRepository.create).not.toHaveBeenCalled();
    });

    it('fails closed when MCID is unavailable and stores nothing', async () => {
        eventDomain.getOneById.mockResolvedValue(buildEvent());
        mcidMemberService.getMember.mockRejectedValue(
            new McidUnavailableException(),
        );

        await expect(domain.create(body)).rejects.toBeInstanceOf(
            McidUnavailableException,
        );
        expect(staffRepository.create).not.toHaveBeenCalled();
    });

    it('does not turn other MCID errors into a non-member answer', async () => {
        eventDomain.getOneById.mockResolvedValue(buildEvent());
        mcidMemberService.getMember.mockRejectedValue(
            new McidResponseException(409),
        );

        await expect(domain.create(body)).rejects.toBeInstanceOf(
            McidResponseException,
        );
    });

    it('throws StaffAlreadyOnStaffException on a unique violation', async () => {
        eventDomain.getOneById.mockResolvedValue(buildEvent());
        mcidMemberService.getMember.mockResolvedValue({ isClubMember: true });
        databaseUtil.isUniqueViolation.mockReturnValue(true);
        staffRepository.create.mockRejectedValue(new Error('duplicate key'));

        await expect(domain.create(body)).rejects.toBeInstanceOf(
            StaffAlreadyOnStaffException,
        );
    });

    it('wraps an unexpected insert error', async () => {
        eventDomain.getOneById.mockResolvedValue(buildEvent());
        mcidMemberService.getMember.mockResolvedValue({ isClubMember: true });
        databaseUtil.isUniqueViolation.mockReturnValue(false);
        staffRepository.create.mockRejectedValue(new Error('boom'));

        await expect(domain.create(body)).rejects.toBeInstanceOf(
            AppUnknownException,
        );
    });

    it('updates the department only', async () => {
        const staff = buildStaff();
        const updated = buildStaff({ department: 'Design' });
        staffRepository.findOneById.mockResolvedValue(staff);
        eventDomain.getOneById.mockResolvedValue(buildEvent());
        staffRepository.updateById.mockResolvedValue(updated);

        await expect(
            domain.update(staff.id, { department: 'Design' }),
        ).resolves.toBe(updated);
        expect(staffRepository.updateById).toHaveBeenCalledWith(staff.id, {
            department: 'Design',
        });
    });

    it('throws StaffArchivedException when editing an archived record', async () => {
        staffRepository.findOneById.mockResolvedValue(
            buildStaff({ archivedAt }),
        );

        await expect(
            domain.update('id', { department: 'Design' }),
        ).rejects.toBeInstanceOf(StaffArchivedException);
        expect(staffRepository.updateById).not.toHaveBeenCalled();
    });

    it('throws StaffArchivedException when the record is archived concurrently', async () => {
        staffRepository.findOneById.mockResolvedValue(buildStaff());
        eventDomain.getOneById.mockResolvedValue(buildEvent());
        staffRepository.updateById.mockResolvedValue(null);

        await expect(
            domain.update('id', { department: 'Design' }),
        ).rejects.toBeInstanceOf(StaffArchivedException);
    });

    it('throws EventArchivedException when editing under an archived event', async () => {
        staffRepository.findOneById.mockResolvedValue(buildStaff());
        eventDomain.getOneById.mockResolvedValue(buildEvent({ archivedAt }));

        await expect(
            domain.update('id', { department: 'Design' }),
        ).rejects.toBeInstanceOf(EventArchivedException);
    });

    it('archives an active record', async () => {
        const archived = buildStaff({ archivedAt });
        staffRepository.findOneById.mockResolvedValue(buildStaff());
        staffRepository.archiveById.mockResolvedValue(archived);

        await expect(domain.archive('id')).resolves.toBe(archived);
    });

    it('throws StaffArchivedException when archiving twice', async () => {
        staffRepository.findOneById.mockResolvedValue(
            buildStaff({ archivedAt }),
        );

        await expect(domain.archive('id')).rejects.toBeInstanceOf(
            StaffArchivedException,
        );
        expect(staffRepository.archiveById).not.toHaveBeenCalled();
    });
});
