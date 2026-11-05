import { AppUnknownException } from '@app/exceptions/app.unknown.exception';
import type { DatabaseUtil } from '@common/database/utils/database.util';
import { EventArchivedException } from '@modules/event/exceptions/event.archived.exception';
import { EventNotFoundException } from '@modules/event/exceptions/event.not-found.exception';
import type { EventDomain } from '@modules/event/domains/event.domain';
import type { IEvent } from '@modules/event/interfaces/event.interface';
import { EnumTeamKind } from '@modules/team/enums/team.kind.enum';
import { TeamDomain } from '@modules/team/domains/team.domain';
import { TeamArchivedException } from '@modules/team/exceptions/team.archived.exception';
import { TeamKindLockedException } from '@modules/team/exceptions/team.kind-locked.exception';
import { TeamNameTakenException } from '@modules/team/exceptions/team.name-taken.exception';
import { TeamNotFoundException } from '@modules/team/exceptions/team.not-found.exception';
import type { ITeam } from '@modules/team/interfaces/team.interface';
import type { TeamRepository } from '@modules/team/repositories/team.repository';

const eventId = 'd3f4b1c5-4e88-4a12-8a58-8e2e04e78a51';

function buildTeam(overrides: Partial<ITeam> = {}): ITeam {
    return {
        id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
        eventId,
        name: 'Logistics',
        description: 'Rooms, food, badges',
        kind: EnumTeamKind.staff,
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

describe('TeamDomain', () => {
    const teamRepository = {
        findWithPaginationOffsetByStaff: vi.fn(),
        findOneById: vi.fn(),
        create: vi.fn(),
        updateById: vi.fn(),
        archiveById: vi.fn(),
    };
    const eventDomain = { getOneById: vi.fn() };
    const databaseUtil = { isUniqueViolation: vi.fn() };
    const domain = new TeamDomain(
        teamRepository as unknown as TeamRepository,
        eventDomain as unknown as EventDomain,
        databaseUtil as unknown as DatabaseUtil,
    );

    beforeEach(() => {
        vi.resetAllMocks();
    });

    it('returns the team when it exists', async () => {
        const team = buildTeam();
        teamRepository.findOneById.mockResolvedValue(team);

        await expect(domain.getOneById(team.id)).resolves.toBe(team);
    });

    it('throws TeamNotFoundException when the team is missing', async () => {
        teamRepository.findOneById.mockResolvedValue(null);

        await expect(domain.getOneById('missing')).rejects.toBeInstanceOf(
            TeamNotFoundException,
        );
    });

    it('creates the team and checks the event first', async () => {
        const team = buildTeam();
        eventDomain.getOneById.mockResolvedValue(buildEvent());
        teamRepository.create.mockResolvedValue(team);

        await expect(
            domain.create({
                eventId,
                name: 'Logistics',
                description: 'Rooms, food, badges',
                kind: EnumTeamKind.staff,
            }),
        ).resolves.toBe(team);
        expect(eventDomain.getOneById).toHaveBeenCalledWith(eventId);
        expect(teamRepository.create).toHaveBeenCalledWith({
            eventId,
            name: 'Logistics',
            description: 'Rooms, food, badges',
            kind: EnumTeamKind.staff,
        });
    });

    it('lets the EventDomain reject a missing event', async () => {
        eventDomain.getOneById.mockRejectedValue(new EventNotFoundException());

        await expect(
            domain.create({
                eventId,
                name: 'Logistics',
                description: '',
                kind: EnumTeamKind.staff,
            }),
        ).rejects.toBeInstanceOf(EventNotFoundException);
        expect(teamRepository.create).not.toHaveBeenCalled();
    });

    it('throws EventArchivedException when the event is archived', async () => {
        eventDomain.getOneById.mockResolvedValue(
            buildEvent({ archivedAt: new Date('2026-10-20T00:00:00.000Z') }),
        );

        await expect(
            domain.create({
                eventId,
                name: 'Logistics',
                description: '',
                kind: EnumTeamKind.staff,
            }),
        ).rejects.toBeInstanceOf(EventArchivedException);
        expect(teamRepository.create).not.toHaveBeenCalled();
    });

    it('throws TeamNameTakenException on a unique violation', async () => {
        eventDomain.getOneById.mockResolvedValue(buildEvent());
        databaseUtil.isUniqueViolation.mockReturnValue(true);
        const duplicate = new Error('duplicate key');
        teamRepository.create.mockRejectedValue(duplicate);

        await expect(
            domain.create({
                eventId,
                name: 'Logistics',
                description: '',
                kind: EnumTeamKind.staff,
            }),
        ).rejects.toBeInstanceOf(TeamNameTakenException);
    });

    it('wraps an unknown create failure in AppUnknownException', async () => {
        eventDomain.getOneById.mockResolvedValue(buildEvent());
        databaseUtil.isUniqueViolation.mockReturnValue(false);
        const failure = new Error('connection lost');
        teamRepository.create.mockRejectedValue(failure);

        await expect(
            domain.create({
                eventId,
                name: 'Logistics',
                description: '',
                kind: EnumTeamKind.staff,
            }),
        ).rejects.toBeInstanceOf(AppUnknownException);
    });

    it('updates the name and the description of an active team', async () => {
        const team = buildTeam();
        const updated = buildTeam({ name: 'Sponsors', description: 'booths' });
        teamRepository.findOneById.mockResolvedValue(team);
        eventDomain.getOneById.mockResolvedValue(buildEvent());
        teamRepository.updateById.mockResolvedValue(updated);

        await expect(
            domain.update(team.id, {
                name: 'Sponsors',
                description: 'booths',
            }),
        ).resolves.toBe(updated);
        expect(teamRepository.updateById).toHaveBeenCalledWith(team.id, {
            name: 'Sponsors',
            description: 'booths',
        });
    });

    it('throws TeamKindLockedException when the kind would change', async () => {
        const team = buildTeam();
        teamRepository.findOneById.mockResolvedValue(team);

        await expect(
            domain.update(team.id, { kind: EnumTeamKind.participant }),
        ).rejects.toBeInstanceOf(TeamKindLockedException);
        expect(teamRepository.updateById).not.toHaveBeenCalled();
    });

    it('accepts the current kind in an update again', async () => {
        const team = buildTeam();
        const updated = buildTeam({ name: 'Logistics 2' });
        teamRepository.findOneById.mockResolvedValue(team);
        eventDomain.getOneById.mockResolvedValue(buildEvent());
        teamRepository.updateById.mockResolvedValue(updated);

        await expect(
            domain.update(team.id, { kind: EnumTeamKind.staff }),
        ).resolves.toBe(updated);
    });

    it('throws TeamArchivedException when updating an archived team', async () => {
        const team = buildTeam({
            archivedAt: new Date('2026-10-15T00:00:00.000Z'),
        });
        teamRepository.findOneById.mockResolvedValue(team);

        await expect(
            domain.update(team.id, { name: 'Sponsors' }),
        ).rejects.toBeInstanceOf(TeamArchivedException);
        expect(teamRepository.updateById).not.toHaveBeenCalled();
    });

    it('throws EventArchivedException when updating a team of an archived event', async () => {
        const team = buildTeam();
        teamRepository.findOneById.mockResolvedValue(team);
        eventDomain.getOneById.mockResolvedValue(
            buildEvent({ archivedAt: new Date('2026-10-20T00:00:00.000Z') }),
        );

        await expect(
            domain.update(team.id, { name: 'Sponsors' }),
        ).rejects.toBeInstanceOf(EventArchivedException);
        expect(teamRepository.updateById).not.toHaveBeenCalled();
    });

    it('throws TeamNameTakenException when a rename hits the unique violation', async () => {
        const team = buildTeam();
        teamRepository.findOneById.mockResolvedValue(team);
        eventDomain.getOneById.mockResolvedValue(buildEvent());
        databaseUtil.isUniqueViolation.mockReturnValue(true);
        const duplicate = new Error('duplicate key');
        teamRepository.updateById.mockRejectedValue(duplicate);

        await expect(
            domain.update(team.id, { name: 'Sponsors' }),
        ).rejects.toBeInstanceOf(TeamNameTakenException);
    });

    it('wraps an unknown update failure in AppUnknownException', async () => {
        const team = buildTeam();
        teamRepository.findOneById.mockResolvedValue(team);
        eventDomain.getOneById.mockResolvedValue(buildEvent());
        databaseUtil.isUniqueViolation.mockReturnValue(false);
        const failure = new Error('connection lost');
        teamRepository.updateById.mockRejectedValue(failure);

        await expect(
            domain.update(team.id, { name: 'Sponsors' }),
        ).rejects.toBeInstanceOf(AppUnknownException);
    });

    it('falls back to TeamArchivedException when the update finds no active row', async () => {
        const team = buildTeam();
        teamRepository.findOneById.mockResolvedValue(team);
        eventDomain.getOneById.mockResolvedValue(buildEvent());
        teamRepository.updateById.mockResolvedValue(null);

        await expect(
            domain.update(team.id, { name: 'Sponsors' }),
        ).rejects.toBeInstanceOf(TeamArchivedException);
    });

    it('archives an active team', async () => {
        const team = buildTeam();
        const archived = buildTeam({
            archivedAt: new Date('2026-10-15T00:00:00.000Z'),
        });
        teamRepository.findOneById.mockResolvedValue(team);
        teamRepository.archiveById.mockResolvedValue(archived);

        await expect(domain.archive(team.id)).resolves.toBe(archived);
        expect(teamRepository.archiveById).toHaveBeenCalledWith(team.id);
    });

    it('throws TeamArchivedException when archiving an archived team', async () => {
        const team = buildTeam({
            archivedAt: new Date('2026-10-15T00:00:00.000Z'),
        });
        teamRepository.findOneById.mockResolvedValue(team);

        await expect(domain.archive(team.id)).rejects.toBeInstanceOf(
            TeamArchivedException,
        );
        expect(teamRepository.archiveById).not.toHaveBeenCalled();
    });
});
