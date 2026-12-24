import { AppUnknownException } from '@app/exceptions/app.unknown.exception';
import type { DatabaseUtil } from '@common/database/utils/database.util';
import { EventArchivedException } from '@modules/event/exceptions/event.archived.exception';
import { EventNotFoundException } from '@modules/event/exceptions/event.not-found.exception';
import type { EventDomain } from '@modules/event/domains/event.domain';
import type { IEvent } from '@modules/event/interfaces/event.interface';
import { TeamDomain } from '@modules/team/domains/team.domain';
import { TeamArchivedException } from '@modules/team/exceptions/team.archived.exception';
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
        archivedAt: null,
        approvedAt: new Date('2026-10-01T00:00:00.000Z'),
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
        approveById: vi.fn(),
        findAllByEventId: vi.fn(),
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

    it('creates the team, approved at once, and checks the event first', async () => {
        const team = buildTeam();
        eventDomain.getOneById.mockResolvedValue(buildEvent());
        teamRepository.create.mockResolvedValue(team);

        await expect(
            domain.create({
                eventId,
                name: 'Logistics',
                description: 'Rooms, food, badges',
            }),
        ).resolves.toBe(team);
        expect(eventDomain.getOneById).toHaveBeenCalledWith(eventId);
        expect(teamRepository.create).toHaveBeenCalledWith({
            eventId,
            name: 'Logistics',
            description: 'Rooms, food, badges',
            approvedAt: expect.any(Date),
        });
    });

    it('lets the EventDomain reject a missing event', async () => {
        eventDomain.getOneById.mockRejectedValue(new EventNotFoundException());

        await expect(
            domain.create({
                eventId,
                name: 'Logistics',
                description: '',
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

    it('approves a team waiting for approval', async () => {
        const waiting = buildTeam({ approvedAt: null });
        const approved = buildTeam({
            approvedAt: new Date('2026-10-15T00:00:00.000Z'),
        });
        teamRepository.findOneById.mockResolvedValue(waiting);
        eventDomain.getOneById.mockResolvedValue(buildEvent());
        teamRepository.approveById.mockResolvedValue(approved);

        await expect(domain.approve(waiting.id)).resolves.toBe(approved);
        expect(teamRepository.approveById).toHaveBeenCalledWith(waiting.id);
    });

    it('returns an approved team as it is when it is approved again', async () => {
        const team = buildTeam();
        teamRepository.findOneById.mockResolvedValue(team);
        eventDomain.getOneById.mockResolvedValue(buildEvent());

        await expect(domain.approve(team.id)).resolves.toBe(team);
        expect(teamRepository.approveById).not.toHaveBeenCalled();
    });

    it('throws TeamArchivedException when approving an archived team', async () => {
        const team = buildTeam({
            approvedAt: null,
            archivedAt: new Date('2026-10-15T00:00:00.000Z'),
        });
        teamRepository.findOneById.mockResolvedValue(team);

        await expect(domain.approve(team.id)).rejects.toBeInstanceOf(
            TeamArchivedException,
        );
        expect(teamRepository.approveById).not.toHaveBeenCalled();
    });

    it('throws EventArchivedException when approving a team of an archived event', async () => {
        const team = buildTeam({ approvedAt: null });
        teamRepository.findOneById.mockResolvedValue(team);
        eventDomain.getOneById.mockResolvedValue(
            buildEvent({ archivedAt: new Date('2026-10-15T00:00:00.000Z') }),
        );

        await expect(domain.approve(team.id)).rejects.toBeInstanceOf(
            EventArchivedException,
        );
        expect(teamRepository.approveById).not.toHaveBeenCalled();
    });

    it('falls back to TeamArchivedException when the approval finds no active row', async () => {
        const team = buildTeam({ approvedAt: null });
        teamRepository.findOneById.mockResolvedValue(team);
        eventDomain.getOneById.mockResolvedValue(buildEvent());
        teamRepository.approveById.mockResolvedValue(null);

        await expect(domain.approve(team.id)).rejects.toBeInstanceOf(
            TeamArchivedException,
        );
    });

    describe('teams chosen on a registration form', () => {
        const alpha = buildTeam({ name: 'Alpha' });
        const archived = buildTeam({
            id: '1c1c1c1c-8f0f-4a53-9a43-2a5f3f2d9e11',
            name: 'Old',
            archivedAt: new Date('2026-10-02T00:00:00.000Z'),
        });
        const waiting = buildTeam({
            id: '2d2d2d2d-8f0f-4a53-9a43-2a5f3f2d9e11',
            name: 'Waiting',
            approvedAt: null,
        });

        it('lists only the teams a participant can join', async () => {
            teamRepository.findAllByEventId.mockResolvedValue([
                alpha,
                archived,
            ]);

            await expect(domain.getJoinableNames(eventId)).resolves.toEqual([
                'Alpha',
            ]);
        });

        it('keeps a team HR has not approved off the list', async () => {
            teamRepository.findAllByEventId.mockResolvedValue([alpha, waiting]);

            await expect(domain.getJoinableNames(eventId)).resolves.toEqual([
                'Alpha',
            ]);
        });

        it('joins a team HR has not approved yet when its name is typed', async () => {
            teamRepository.findAllByEventId.mockResolvedValue([waiting]);

            await expect(
                domain.findOrCreateByName(eventId, 'waiting'),
            ).resolves.toBe(waiting);
            await expect(
                domain.findOrCreateByName(eventId, 'Waitng'),
            ).resolves.toBe(waiting);
            expect(teamRepository.create).not.toHaveBeenCalled();
        });

        it('joins an existing team whatever the case and spaces', async () => {
            teamRepository.findAllByEventId.mockResolvedValue([alpha]);

            await expect(
                domain.findOrCreateByName(eventId, '  aLPHA '),
            ).resolves.toBe(alpha);
            expect(teamRepository.create).not.toHaveBeenCalled();
        });

        it('creates the team, waiting for HR approval, when the event has none of that name', async () => {
            teamRepository.findAllByEventId.mockResolvedValue([alpha]);
            const created = buildTeam({ name: 'Bravo' });
            teamRepository.create.mockResolvedValue(created);

            await expect(
                domain.findOrCreateByName(eventId, ' Bravo '),
            ).resolves.toBe(created);
            expect(teamRepository.create).toHaveBeenCalledWith({
                eventId,
                name: 'Bravo',
                description: '',
                approvedAt: null,
            });
        });

        it('never joins or recreates an archived team', async () => {
            teamRepository.findAllByEventId.mockResolvedValue([archived]);

            await expect(
                domain.findOrCreateByName(eventId, 'old'),
            ).resolves.toBeNull();
            expect(teamRepository.create).not.toHaveBeenCalled();
        });

        it('joins the team another registration created meanwhile', async () => {
            const bravo = buildTeam({ name: 'Bravo' });
            teamRepository.findAllByEventId
                .mockResolvedValueOnce([])
                .mockResolvedValueOnce([bravo]);
            teamRepository.create.mockRejectedValue(new Error('duplicate key'));
            databaseUtil.isUniqueViolation.mockReturnValue(true);

            await expect(
                domain.findOrCreateByName(eventId, 'bravo'),
            ).resolves.toBe(bravo);
        });
    });

    describe('resolveByName', () => {
        const alpha = buildTeam({ id: 't-alpha', name: 'Alpha' });
        const archived = buildTeam({
            id: 't-old',
            name: 'Old Guard',
            archivedAt: new Date('2026-10-02T00:00:00.000Z'),
        });

        it('joins a team spelled with other accents, punctuation or spaces', async () => {
            const team = buildTeam({ name: 'Équipe Alpha' });
            teamRepository.findAllByEventId.mockResolvedValue([team]);

            await expect(
                domain.resolveByName(eventId, 'equipe-alpha!'),
            ).resolves.toEqual({ team, typedName: 'equipe-alpha!' });
            expect(teamRepository.create).not.toHaveBeenCalled();
        });

        it('joins the team a typo meant, and remembers what was typed', async () => {
            teamRepository.findAllByEventId.mockResolvedValue([alpha]);

            await expect(
                domain.resolveByName(eventId, 'Alpah'),
            ).resolves.toEqual({ team: alpha, typedName: 'Alpah' });
            expect(teamRepository.create).not.toHaveBeenCalled();
        });

        it('remembers nothing when the name is the team name, whatever the case', async () => {
            teamRepository.findAllByEventId.mockResolvedValue([alpha]);

            await expect(
                domain.resolveByName(eventId, ' ALPHA '),
            ).resolves.toEqual({ team: alpha, typedName: null });
        });

        it('creates a separate team for a name that is not alike enough', async () => {
            teamRepository.findAllByEventId.mockResolvedValue([alpha]);
            const created = buildTeam({ id: 't-beta', name: 'Beta Squad' });
            teamRepository.create.mockResolvedValue(created);

            await expect(
                domain.resolveByName(eventId, 'Beta Squad'),
            ).resolves.toEqual({ team: created, typedName: null });
        });

        it('keeps numbered and lettered siblings apart', async () => {
            const one = buildTeam({ id: 't1', name: 'Team 1' });
            const a = buildTeam({ id: 'ta', name: 'Group A' });
            teamRepository.findAllByEventId.mockResolvedValue([one, a]);
            teamRepository.create.mockImplementation((data: { name: string }) =>
                Promise.resolve(buildTeam({ name: data.name })),
            );

            await domain.resolveByName(eventId, 'Team 2');
            await domain.resolveByName(eventId, 'Group B');

            expect(teamRepository.create).toHaveBeenCalledTimes(2);
        });

        it('never matches by similarity to an archived team', async () => {
            teamRepository.findAllByEventId.mockResolvedValue([archived]);
            const created = buildTeam({ name: 'Old Guarg' });
            teamRepository.create.mockResolvedValue(created);

            await expect(
                domain.resolveByName(eventId, 'Old Guarg'),
            ).resolves.toEqual({ team: created, typedName: null });
        });

        it('still refuses the exact name of an archived team', async () => {
            teamRepository.findAllByEventId.mockResolvedValue([archived]);

            await expect(
                domain.resolveByName(eventId, 'old guard'),
            ).resolves.toEqual({ team: null, typedName: null });
            expect(teamRepository.create).not.toHaveBeenCalled();
        });

        it('gives a tie between two alike teams to the older one', async () => {
            const newer = buildTeam({
                id: 't-new',
                name: 'Alphi',
                createdAt: new Date('2026-10-05T00:00:00.000Z'),
            });
            const older = buildTeam({
                id: 't-old2',
                name: 'Alphe',
                createdAt: new Date('2026-10-02T00:00:00.000Z'),
            });
            teamRepository.findAllByEventId.mockResolvedValue([newer, older]);

            const { team } = await domain.resolveByName(eventId, 'Alpha');

            expect(team).toBe(older);
        });

        it('collapses spaces in the name it creates', async () => {
            teamRepository.findAllByEventId.mockResolvedValue([]);
            teamRepository.create.mockResolvedValue(buildTeam());

            await domain.resolveByName(eventId, '  Robo   Warriors ');

            expect(teamRepository.create).toHaveBeenCalledWith({
                eventId,
                name: 'Robo Warriors',
                description: '',
                approvedAt: null,
            });
        });
    });
});
