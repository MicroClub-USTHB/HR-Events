import type { PaginationService } from '@common/pagination/services/pagination.service';
import type { PersonDomain } from '@modules/person/domains/person.domain';
import type { IEventPersonDetail } from '@modules/person/interfaces/person.event-person.interface';
import { PersonHttpService } from '@modules/person/services/person.http.service';
import { PersonUtil } from '@modules/person/utils/person.util';

const eventId = 'd3f4b1c5-4e88-4a12-8a58-8e2e04e78a51';
const eventPersonId = 'b7c1d8e9-2a3b-4c5d-8e9f-0a1b2c3d4e5f';
const personId = '55e03c03-3f33-4f6b-9a4e-1b2c3d4e5f60';
const typeId = '9a41c1b0-1c9a-4b0d-8d0e-6f2a3b4c5d6e';
const stageId = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';
const workflowId = '2b3c4d5e-6f70-4b8c-9d0e-1f2a3b4c5d6e';
const teamId = '3c4d5e6f-7081-4c9d-0e1f-2a3b4c5d6e70';

function buildDetail(
    overrides: Partial<IEventPersonDetail> = {},
): IEventPersonDetail {
    return {
        id: eventPersonId,
        eventId,
        personId,
        typeId,
        workflowId,
        stageId,
        teamId: null,
        teamTypedName: null,
        sourceSubmissionId: null,
        addedBy: null,
        name: 'Aya Benali',
        email: 'aya@club.dz',
        discordId: null,
        organization: null,
        phone: null,
        hasUnresolvedMismatch: false,
        createdAt: new Date('2026-10-01T00:00:00.000Z'),
        updatedAt: new Date('2026-10-01T00:00:00.000Z'),
        ...overrides,
    };
}

describe('PersonHttpService', () => {
    const personDomain = {
        getListOffsetByStaff: vi.fn(),
        getSummaryByEventId: vi.fn(),
        getOneDetailById: vi.fn(),
        updatePerson: vi.fn(),
        assignTeam: vi.fn(),
    };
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

    it("wraps the event's headcount as the response data", async () => {
        const summary = {
            total: 1,
            byType: [{ typeId, count: 1 }],
            byStage: [{ workflowId, stageId, count: 1 }],
            unresolvedMismatches: 0,
        };
        personDomain.getSummaryByEventId.mockResolvedValue(summary);

        await expect(service.getSummary({ eventId })).resolves.toEqual({
            data: summary,
        });
        expect(personDomain.getSummaryByEventId).toHaveBeenCalledWith(eventId);
    });

    it('maps the event person page to response DTOs and keeps the page metadata', async () => {
        personDomain.getListOffsetByStaff.mockResolvedValue({
            data: [buildDetail()],
            total: 1,
            page: 1,
            pageSize: 20,
        });

        const result = await service.getListOffsetByStaff({
            page: 1,
            pageSize: 20,
            eventId,
            search: 'aya',
        });

        expect(result).toEqual({
            data: [
                {
                    eventPersonId,
                    personId,
                    eventId,
                    typeId,
                    workflowId,
                    stageId,
                    teamId: null,
                    teamTypedName: null,
                    sourceSubmissionId: null,
                    addedBy: null,
                    name: 'Aya Benali',
                    email: 'aya@club.dz',
                    discordId: null,
                    organization: null,
                    phone: null,
                    hasUnresolvedMismatch: false,
                },
            ],
            total: 1,
            page: 1,
            pageSize: 20,
        });
        expect(personDomain.getListOffsetByStaff).toHaveBeenCalledWith(
            { page: 1, pageSize: 20, limit: 20, offset: 0 },
            { eventId, search: 'aya' },
        );
    });

    it('maps one event person through the domain', async () => {
        const detail = buildDetail({ teamId });
        personDomain.getOneDetailById.mockResolvedValue(detail);

        const result = await service.getOneById({ eventPersonId });

        expect(result.data).toEqual({
            eventPersonId,
            personId,
            eventId,
            typeId,
            workflowId,
            stageId,
            teamId,
            teamTypedName: null,
            sourceSubmissionId: null,
            addedBy: null,
            name: 'Aya Benali',
            email: 'aya@club.dz',
            discordId: null,
            organization: null,
            phone: null,
            hasUnresolvedMismatch: false,
        });
    });

    it('updates the person and maps the refreshed event person', async () => {
        const refreshed = buildDetail({ phone: '0555' });
        personDomain.updatePerson.mockResolvedValue(refreshed);

        const result = await service.updatePerson(
            { eventPersonId },
            { phone: '0555' },
        );

        expect(result.data.phone).toBe('0555');
        expect(personDomain.updatePerson).toHaveBeenCalledWith(eventPersonId, {
            phone: '0555',
        });
    });

    it('assigns the team and maps the refreshed event person', async () => {
        const refreshed = buildDetail({ teamId });
        personDomain.assignTeam.mockResolvedValue(refreshed);

        const result = await service.assignTeam({ eventPersonId }, { teamId });

        expect(result.data.teamId).toBe(teamId);
        expect(personDomain.assignTeam).toHaveBeenCalledWith(eventPersonId, {
            teamId,
        });
    });
});
