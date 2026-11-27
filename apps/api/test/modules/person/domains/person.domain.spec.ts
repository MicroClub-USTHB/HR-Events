import type { IEvent } from '@modules/event/interfaces/event.interface';
import { EventArchivedException } from '@modules/event/exceptions/event.archived.exception';
import { EventDomain } from '@modules/event/domains/event.domain';
import { TeamArchivedException } from '@modules/team/exceptions/team.archived.exception';
import { TeamDomain } from '@modules/team/domains/team.domain';
import { TeamNotFoundException } from '@modules/team/exceptions/team.not-found.exception';
import { McidResponseException } from '@common/mcid/exceptions/mcid.response.exception';
import { McidMemberService } from '@common/mcid/services/mcid.member.service';
import { McidUnavailableException } from '@common/mcid/exceptions/mcid.unavailable.exception';
import { Logger } from '@nestjs/common';
import { AppUnknownException } from '@app/exceptions/app.unknown.exception';
import type { DatabaseUtil } from '@common/database/utils/database.util';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import { PersonDomain } from '@modules/person/domains/person.domain';
import { PersonTypeArchivedException } from '@modules/person/exceptions/person.type.archived.exception';
import { PersonTypeDomain } from '@modules/person/domains/person.type.domain';
import type { IPersonType } from '@modules/person/interfaces/person.type.interface';
import { EventPersonAlreadyExistsException } from '@modules/person/exceptions/person.event-person.already-exists.exception';
import { EventPersonNotFoundException } from '@modules/person/exceptions/person.event-person.not-found.exception';
import { EventPersonNotParticipantException } from '@modules/person/exceptions/person.event-person.not-participant.exception';
import { EventPersonTeamEventMismatchException } from '@modules/person/exceptions/person.event-person.team-event-mismatch.exception';
import { PersonDiscordIdTakenException } from '@modules/person/exceptions/person.discord-id-taken.exception';
import { PersonEmailTakenException } from '@modules/person/exceptions/person.email-taken.exception';
import { PersonMemberRequiredException } from '@modules/person/exceptions/person.member-required.exception';
import { PersonNotFoundException } from '@modules/person/exceptions/person.not-found.exception';
import { EventPersonUpdateRequestSchema } from '@modules/person/dtos/request/person.event-person.update.request.dto';
import type {
    IEventPerson,
    IEventPersonDetail,
} from '@modules/person/interfaces/person.event-person.interface';
import type {
    IPerson,
    IPersonUpdateData,
} from '@modules/person/interfaces/person.interface';
import type { PersonRepository } from '@modules/person/repositories/person.repository';
import type { PersonIdentityMismatchDomain } from '@modules/person/domains/person.identity-mismatch.domain';
import type { EventPersonRepository } from '@modules/person/repositories/person.event-person.repository';

const eventId = 'd3f4b1c5-4e88-4a12-8a58-8e2e04e78a51';
const otherEventId = 'a7c3d1e2-9f40-4b6a-8b19-5c2e8f0a3d64';
const personId = '55e03c03-3f33-4f6b-9a4e-1b2c3d4e5f60';
const otherPersonId = '61f04d14-4c44-4a7c-8b5f-2c3d4e5f6a71';
const eventPersonId = 'b7c1d8e9-2a3b-4c5d-8e9f-0a1b2c3d4e5f';
const typeId = '9a41c1b0-1c9a-4b0d-8d0e-6f2a3b4c5d6e';
const staffTypeId = '7a41c1b0-1c9a-4b0d-8d0e-6f2a3b4c5d60';
const stageId = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';
const workflowId = '2b3c4d5e-6f70-4b8c-9d0e-1f2a3b4c5d6e';
const teamId = '3c4d5e6f-7081-4c9d-0e1f-2a3b4c5d6e70';

const rowDates = {
    createdAt: new Date('2026-10-01T00:00:00.000Z'),
    updatedAt: new Date('2026-10-01T00:00:00.000Z'),
};

function buildPerson(overrides: Partial<IPerson> = {}): IPerson {
    return {
        id: personId,
        name: 'Aya Benali',
        email: 'aya@club.dz',
        discordId: null,
        organization: null,
        phone: null,
        ...rowDates,
        ...overrides,
    };
}

function buildEventPerson(overrides: Partial<IEventPerson> = {}): IEventPerson {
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
        ...rowDates,
        ...overrides,
    };
}

function buildDetail(
    overrides: Partial<IEventPersonDetail> = {},
): IEventPersonDetail {
    return {
        ...buildEventPerson(),
        name: 'Aya Benali',
        email: 'aya@club.dz',
        discordId: null,
        organization: null,
        phone: null,
        hasUnresolvedMismatch: false,
        ...overrides,
    };
}

function buildPersonType(overrides: Partial<IPersonType> = {}): IPersonType {
    return {
        id: typeId,
        name: 'participant',
        position: 2,
        isBuiltin: true,
        archivedAt: null,
        ...rowDates,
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
        ...rowDates,
        ...overrides,
    };
}

function updateDtoOf(body: unknown) {
    const parsed = EventPersonUpdateRequestSchema.parse(body);

    return parsed;
}

describe('PersonDomain', () => {
    const personRepository = {
        findOneById: vi.fn(),
        findOneByEmail: vi.fn(),
        findOneByDiscordId: vi.fn(),
        create: vi.fn(),
        createInTx: vi.fn(),
        updateById: vi.fn(),
        countByWorkflowId: vi.fn(),
        countByStageId: vi.fn(),
    };
    const eventPersonRepository = {
        findWithPaginationOffsetByStaff: vi.fn(),
        summarizeByEventId: vi.fn(),
        findOneById: vi.fn(),
        findOneDetailById: vi.fn(),
        findOneByEventIdAndPersonId: vi.fn(),
        create: vi.fn(),
        createInTx: vi.fn(),
        updateById: vi.fn(),
        updateByIdInTx: vi.fn(),
        countByWorkflowId: vi.fn(),
        countByStageId: vi.fn(),
        findAllByEventIdAndStageIds: vi.fn(),
    };
    const personTypeDomain = {
        getOneById: vi.fn(),
        assertUsable: vi.fn(),
    };
    const eventDomain = { getOneById: vi.fn() };
    const teamDomain = { getOneById: vi.fn() };
    const mcidMemberService = { getMember: vi.fn() };
    const databaseUtil = {
        isUniqueViolation: vi.fn(),
        isForeignKeyViolation: vi.fn(),
    };
    const personIdentityMismatchDomain = { record: vi.fn() };
    const domain = new PersonDomain(
        personRepository as unknown as PersonRepository,
        eventPersonRepository as unknown as EventPersonRepository,
        personTypeDomain as unknown as PersonTypeDomain,
        eventDomain as unknown as EventDomain,
        teamDomain as unknown as TeamDomain,
        mcidMemberService as unknown as McidMemberService,
        databaseUtil as unknown as DatabaseUtil,
        personIdentityMismatchDomain as unknown as PersonIdentityMismatchDomain,
    );
    const warnSpy = vi.spyOn(Logger.prototype, 'warn');

    beforeEach(() => {
        vi.resetAllMocks();
        warnSpy.mockImplementation(() => undefined);
        databaseUtil.isUniqueViolation.mockReturnValue(false);
        databaseUtil.isForeignKeyViolation.mockReturnValue(false);
        // An active event unless a test says otherwise.
        eventDomain.getOneById.mockResolvedValue(buildEvent());
    });

    describe('getOneDetailById', () => {
        it('returns the event person detail', async () => {
            const detail = buildDetail();
            eventPersonRepository.findOneDetailById.mockResolvedValue(detail);

            await expect(domain.getOneDetailById(eventPersonId)).resolves.toBe(
                detail,
            );
        });

        it('throws EventPersonNotFoundException when it is missing', async () => {
            eventPersonRepository.findOneDetailById.mockResolvedValue(null);

            await expect(
                domain.getOneDetailById(eventPersonId),
            ).rejects.toBeInstanceOf(EventPersonNotFoundException);
        });
    });

    describe('matchOrCreatePerson', () => {
        it('reuses the person matched by Discord ID even when the email differs', async () => {
            const discordPerson = buildPerson({
                email: 'old@club.dz',
                discordId: '123456789012345678',
            });
            const emailPerson = buildPerson({ id: otherPersonId });
            personRepository.findOneByDiscordId.mockResolvedValue(
                discordPerson,
            );
            personRepository.findOneByEmail.mockResolvedValue(emailPerson);
            personRepository.create.mockResolvedValue(buildPerson());

            await expect(
                domain.matchOrCreatePerson({
                    name: 'Aya Benali',
                    email: 'new@club.dz',
                    discordId: '123456789012345678',
                    organization: null,
                }),
            ).resolves.toBe(discordPerson);
            expect(personRepository.create).not.toHaveBeenCalled();
        });

        it('records the mismatch with the event and source, and logs ids only', async () => {
            const discordPerson = buildPerson({
                discordId: '123456789012345678',
            });
            const emailPerson = buildPerson({ id: otherPersonId });
            personRepository.findOneByDiscordId.mockResolvedValue(
                discordPerson,
            );
            personRepository.findOneByEmail.mockResolvedValue(emailPerson);

            await domain.matchOrCreatePerson({
                name: 'Aya Benali',
                email: 'other@club.dz',
                discordId: '123456789012345678',
                organization: null,
                eventId,
                source: 'submission',
            });

            expect(personIdentityMismatchDomain.record).toHaveBeenCalledWith({
                keptPersonId: discordPerson.id,
                otherPersonId: emailPerson.id,
                eventId,
                source: 'submission',
            });
            expect(warnSpy).toHaveBeenCalledTimes(1);
            expect(String(warnSpy.mock.calls[0]?.[0])).toContain(
                discordPerson.id,
            );
            expect(String(warnSpy.mock.calls[0]?.[0])).toContain(
                emailPerson.id,
            );
        });

        it('does not log a mismatch when both fields point at the same person', async () => {
            const person = buildPerson({
                email: 'aya@club.dz',
                discordId: '123456789012345678',
            });
            personRepository.findOneByDiscordId.mockResolvedValue(person);
            personRepository.findOneByEmail.mockResolvedValue(person);

            await domain.matchOrCreatePerson({
                name: 'Aya Benali',
                email: 'aya@club.dz',
                discordId: '123456789012345678',
                organization: null,
            });

            expect(warnSpy).not.toHaveBeenCalled();
            expect(personIdentityMismatchDomain.record).not.toHaveBeenCalled();
        });

        it('records a null event and source when the caller gives none', async () => {
            const discordPerson = buildPerson({
                discordId: '123456789012345678',
            });
            const emailPerson = buildPerson({ id: otherPersonId });
            personRepository.findOneByDiscordId.mockResolvedValue(
                discordPerson,
            );
            personRepository.findOneByEmail.mockResolvedValue(emailPerson);

            await domain.matchOrCreatePerson({
                name: 'Aya',
                email: 'other@club.dz',
                discordId: '123456789012345678',
                organization: null,
            });

            expect(personIdentityMismatchDomain.record).toHaveBeenCalledWith({
                keptPersonId: discordPerson.id,
                otherPersonId: emailPerson.id,
                eventId: null,
                source: null,
            });
        });

        it('reuses the person matched by normalised email', async () => {
            const emailPerson = buildPerson({ email: 'aya@club.dz' });
            personRepository.findOneByDiscordId.mockResolvedValue(null);
            personRepository.findOneByEmail.mockResolvedValue(emailPerson);

            await expect(
                domain.matchOrCreatePerson({
                    name: 'Aya',
                    email: '  AYA@club.dz  ',
                    discordId: null,
                    organization: null,
                }),
            ).resolves.toBe(emailPerson);
            expect(personRepository.findOneByEmail).toHaveBeenCalledWith(
                'aya@club.dz',
            );
            expect(personRepository.create).not.toHaveBeenCalled();
        });

        it('creates the person with a lower-cased trimmed email when nobody matches', async () => {
            const created = buildPerson({ email: 'new@club.dz' });
            personRepository.findOneByDiscordId.mockResolvedValue(null);
            personRepository.findOneByEmail.mockResolvedValue(null);
            personRepository.create.mockResolvedValue(created);

            await expect(
                domain.matchOrCreatePerson({
                    name: '  Nour Amrani  ',
                    email: '  NEW@club.dz  ',
                    discordId: ' 123456789012345678 ',
                    organization: ' Nexa ',
                }),
            ).resolves.toBe(created);
            expect(personRepository.create).toHaveBeenCalledWith({
                name: 'Nour Amrani',
                email: 'new@club.dz',
                discordId: '123456789012345678',
                organization: 'Nexa',
            });
        });

        it('throws PersonDiscordIdTakenException when the Discord ID is taken', async () => {
            const violation = {
                code: '23505',
                constraint: 'persons_discord_id_unique',
            };
            personRepository.findOneByDiscordId.mockResolvedValue(null);
            personRepository.findOneByEmail.mockResolvedValue(null);
            personRepository.create.mockRejectedValue(violation);
            databaseUtil.isUniqueViolation.mockReturnValue(true);

            await expect(
                domain.matchOrCreatePerson({
                    name: 'Nour',
                    email: 'nour@club.dz',
                    discordId: '123456789012345678',
                    organization: null,
                }),
            ).rejects.toBeInstanceOf(PersonDiscordIdTakenException);
        });

        it('reuses the person a concurrent call created between the lookup and the insert', async () => {
            const concurrent = buildPerson({ email: 'nour@club.dz' });
            personRepository.findOneByDiscordId.mockResolvedValue(null);
            personRepository.findOneByEmail
                .mockResolvedValueOnce(null)
                .mockResolvedValueOnce(concurrent);
            personRepository.create.mockRejectedValue({
                code: '23505',
                constraint: 'persons_email_unique',
            });
            databaseUtil.isUniqueViolation.mockReturnValue(true);

            await expect(
                domain.matchOrCreatePerson({
                    name: 'Nour',
                    email: 'nour@club.dz',
                    discordId: null,
                    organization: null,
                }),
            ).resolves.toBe(concurrent);
            expect(personRepository.findOneByEmail).toHaveBeenCalledTimes(2);
        });

        it('throws PersonEmailTakenException when another unique field is taken', async () => {
            const violation = {
                code: '23505',
                constraint: 'persons_email_unique',
            };
            personRepository.findOneByDiscordId.mockResolvedValue(null);
            personRepository.findOneByEmail.mockResolvedValue(null);
            personRepository.create.mockRejectedValue(violation);
            databaseUtil.isUniqueViolation.mockReturnValue(true);

            await expect(
                domain.matchOrCreatePerson({
                    name: 'Nour',
                    email: 'nour@club.dz',
                    discordId: null,
                    organization: null,
                }),
            ).rejects.toBeInstanceOf(PersonEmailTakenException);
        });

        it('wraps an unknown create failure in AppUnknownException', async () => {
            personRepository.findOneByDiscordId.mockResolvedValue(null);
            personRepository.findOneByEmail.mockResolvedValue(null);
            personRepository.create.mockRejectedValue(
                new Error('connection lost'),
            );

            await expect(
                domain.matchOrCreatePerson({
                    name: 'Nour',
                    email: 'nour@club.dz',
                    discordId: null,
                    organization: null,
                }),
            ).rejects.toBeInstanceOf(AppUnknownException);
        });
    });

    describe('findBySubmitter', () => {
        it('returns the event person of the submitter matched by Discord ID first', async () => {
            const discordPerson = buildPerson({
                discordId: '123456789012345678',
            });
            const eventPerson = buildEventPerson();
            personRepository.findOneByDiscordId.mockResolvedValue(
                discordPerson,
            );
            personRepository.findOneByEmail.mockResolvedValue(
                buildPerson({ id: otherPersonId }),
            );
            eventPersonRepository.findOneByEventIdAndPersonId.mockResolvedValue(
                eventPerson,
            );

            await expect(
                domain.findBySubmitter(eventId, {
                    discordId: '123456789012345678',
                    email: 'other@club.dz',
                }),
            ).resolves.toBe(eventPerson);
            expect(
                eventPersonRepository.findOneByEventIdAndPersonId,
            ).toHaveBeenCalledWith(eventId, discordPerson.id);
        });

        it('falls back to the email when the Discord person misses the event', async () => {
            const discordPerson = buildPerson({
                discordId: '123456789012345678',
            });
            const eventPerson = buildEventPerson({ personId: otherPersonId });
            personRepository.findOneByDiscordId.mockResolvedValue(
                discordPerson,
            );
            personRepository.findOneByEmail.mockResolvedValue(
                buildPerson({ id: otherPersonId, email: 'aya@club.dz' }),
            );
            eventPersonRepository.findOneByEventIdAndPersonId
                .mockResolvedValueOnce(null)
                .mockResolvedValueOnce(eventPerson);

            await expect(
                domain.findBySubmitter(eventId, {
                    discordId: '123456789012345678',
                    email: '  AYA@club.dz  ',
                }),
            ).resolves.toBe(eventPerson);
            expect(personRepository.findOneByEmail).toHaveBeenCalledWith(
                'aya@club.dz',
            );
        });

        it('returns null when neither identity matches', async () => {
            personRepository.findOneByDiscordId.mockResolvedValue(null);
            personRepository.findOneByEmail.mockResolvedValue(null);

            await expect(
                domain.findBySubmitter(eventId, {
                    discordId: '123456789012345678',
                    email: 'aya@club.dz',
                }),
            ).resolves.toBeNull();
        });

        it('returns null without an email lookup when only the Discord ID misses', async () => {
            personRepository.findOneByDiscordId.mockResolvedValue(null);

            await expect(
                domain.findBySubmitter(eventId, {
                    discordId: '123456789012345678',
                    email: null,
                }),
            ).resolves.toBeNull();
            expect(personRepository.findOneByEmail).not.toHaveBeenCalled();
        });
    });

    describe('createEventPerson', () => {
        const validInput = {
            eventId,
            personId,
            typeId,
            workflowId,
            stageId,
        } as const;

        it('creates the event person for a participant type', async () => {
            const event = buildEvent();
            const personType = buildPersonType();
            eventDomain.getOneById.mockResolvedValue(event);
            personTypeDomain.assertUsable.mockResolvedValue(personType);
            const created = buildEventPerson();
            eventPersonRepository.create.mockResolvedValue(created);

            await expect(
                domain.createEventPerson({ ...validInput }),
            ).resolves.toBe(created);
            expect(eventPersonRepository.create).toHaveBeenCalledWith({
                ...validInput,
            });
        });

        it('throws EventArchivedException when the event is archived', async () => {
            eventDomain.getOneById.mockResolvedValue(
                buildEvent({
                    archivedAt: new Date('2026-10-20T00:00:00.000Z'),
                }),
            );

            await expect(
                domain.createEventPerson({ ...validInput }),
            ).rejects.toBeInstanceOf(EventArchivedException);
            expect(eventPersonRepository.create).not.toHaveBeenCalled();
        });

        it('throws PersonTypeArchivedException when the type is archived', async () => {
            eventDomain.getOneById.mockResolvedValue(buildEvent());
            personTypeDomain.assertUsable.mockRejectedValue(
                new PersonTypeArchivedException(),
            );

            await expect(
                domain.createEventPerson({ ...validInput }),
            ).rejects.toBeInstanceOf(PersonTypeArchivedException);
            expect(eventPersonRepository.create).not.toHaveBeenCalled();
        });

        it('throws PersonMemberRequiredException when a staff event person has no Discord ID', async () => {
            eventDomain.getOneById.mockResolvedValue(buildEvent());
            personTypeDomain.assertUsable.mockResolvedValue(
                buildPersonType({ id: staffTypeId, name: 'staff' }),
            );
            personRepository.findOneById.mockResolvedValue(buildPerson());

            await expect(
                domain.createEventPerson({
                    ...validInput,
                    typeId: staffTypeId,
                }),
            ).rejects.toBeInstanceOf(PersonMemberRequiredException);
            expect(mcidMemberService.getMember).not.toHaveBeenCalled();
            expect(eventPersonRepository.create).not.toHaveBeenCalled();
        });

        it('throws PersonMemberRequiredException when MCID says the Discord ID is not a member', async () => {
            eventDomain.getOneById.mockResolvedValue(buildEvent());
            personTypeDomain.assertUsable.mockResolvedValue(
                buildPersonType({ id: staffTypeId, name: 'staff' }),
            );
            personRepository.findOneById.mockResolvedValue(
                buildPerson({ discordId: '123456789012345678' }),
            );
            mcidMemberService.getMember.mockResolvedValue({
                isClubMember: false,
            });

            await expect(
                domain.createEventPerson({
                    ...validInput,
                    typeId: staffTypeId,
                }),
            ).rejects.toBeInstanceOf(PersonMemberRequiredException);
            expect(eventPersonRepository.create).not.toHaveBeenCalled();
        });

        it('throws PersonMemberRequiredException when MCID has no such member', async () => {
            eventDomain.getOneById.mockResolvedValue(buildEvent());
            personTypeDomain.assertUsable.mockResolvedValue(
                buildPersonType({ id: staffTypeId, name: 'staff' }),
            );
            personRepository.findOneById.mockResolvedValue(
                buildPerson({ discordId: '123456789012345678' }),
            );
            mcidMemberService.getMember.mockRejectedValue(
                new McidResponseException(404),
            );

            await expect(
                domain.createEventPerson({
                    ...validInput,
                    typeId: staffTypeId,
                }),
            ).rejects.toBeInstanceOf(PersonMemberRequiredException);
            expect(eventPersonRepository.create).not.toHaveBeenCalled();
        });

        it('fails closed on an MCID outage by rethrowing McidUnavailableException', async () => {
            eventDomain.getOneById.mockResolvedValue(buildEvent());
            personTypeDomain.assertUsable.mockResolvedValue(
                buildPersonType({ id: staffTypeId, name: 'staff' }),
            );
            personRepository.findOneById.mockResolvedValue(
                buildPerson({ discordId: '123456789012345678' }),
            );
            mcidMemberService.getMember.mockRejectedValue(
                new McidUnavailableException(),
            );

            await expect(
                domain.createEventPerson({
                    ...validInput,
                    typeId: staffTypeId,
                }),
            ).rejects.toBeInstanceOf(McidUnavailableException);
            expect(eventPersonRepository.create).not.toHaveBeenCalled();
        });

        it('creates a staff event person when MCID confirms the member', async () => {
            eventDomain.getOneById.mockResolvedValue(buildEvent());
            personTypeDomain.assertUsable.mockResolvedValue(
                buildPersonType({ id: staffTypeId, name: 'staff' }),
            );
            personRepository.findOneById.mockResolvedValue(
                buildPerson({ discordId: '123456789012345678' }),
            );
            mcidMemberService.getMember.mockResolvedValue({
                isClubMember: true,
            });
            const created = buildEventPerson({ typeId: staffTypeId });
            eventPersonRepository.create.mockResolvedValue(created);

            await expect(
                domain.createEventPerson({
                    ...validInput,
                    typeId: staffTypeId,
                }),
            ).resolves.toBe(created);
        });

        it('rejects a team for a staff event person', async () => {
            eventDomain.getOneById.mockResolvedValue(buildEvent());
            personTypeDomain.assertUsable.mockResolvedValue(
                buildPersonType({ id: staffTypeId, name: 'staff' }),
            );

            await expect(
                domain.createEventPerson({
                    ...validInput,
                    typeId: staffTypeId,
                    teamId,
                }),
            ).rejects.toBeInstanceOf(EventPersonNotParticipantException);
            expect(teamDomain.getOneById).not.toHaveBeenCalled();
            expect(eventPersonRepository.create).not.toHaveBeenCalled();
        });

        it('rejects a team for a jury event person', async () => {
            eventDomain.getOneById.mockResolvedValue(buildEvent());
            personTypeDomain.assertUsable.mockResolvedValue(
                buildPersonType({ id: typeId, name: 'jury', isBuiltin: false }),
            );

            await expect(
                domain.createEventPerson({ ...validInput, teamId }),
            ).rejects.toBeInstanceOf(EventPersonNotParticipantException);
        });

        it('rejects an archived team', async () => {
            eventDomain.getOneById.mockResolvedValue(buildEvent());
            personTypeDomain.assertUsable.mockResolvedValue(buildPersonType());
            teamDomain.getOneById.mockResolvedValue({
                id: teamId,
                eventId,
                archivedAt: new Date('2026-10-15T00:00:00.000Z'),
            });

            await expect(
                domain.createEventPerson({ ...validInput, teamId }),
            ).rejects.toBeInstanceOf(TeamArchivedException);
            expect(eventPersonRepository.create).not.toHaveBeenCalled();
        });

        it('rejects a team from another event', async () => {
            eventDomain.getOneById.mockResolvedValue(buildEvent());
            personTypeDomain.assertUsable.mockResolvedValue(buildPersonType());
            teamDomain.getOneById.mockResolvedValue({
                id: teamId,
                eventId: otherEventId,
                archivedAt: null,
            });

            await expect(
                domain.createEventPerson({ ...validInput, teamId }),
            ).rejects.toBeInstanceOf(EventPersonTeamEventMismatchException);
        });

        it('throws PersonNotFoundException when the person does not exist', async () => {
            personTypeDomain.assertUsable.mockResolvedValue(buildPersonType());
            eventPersonRepository.create.mockRejectedValue({ code: '23503' });
            databaseUtil.isForeignKeyViolation.mockReturnValue(true);

            await expect(
                domain.createEventPerson({ ...validInput }),
            ).rejects.toBeInstanceOf(PersonNotFoundException);
        });

        it('throws EventPersonAlreadyExistsException on the unique event + person pair', async () => {
            eventDomain.getOneById.mockResolvedValue(buildEvent());
            personTypeDomain.assertUsable.mockResolvedValue(buildPersonType());
            const violation = { code: '23505' };
            eventPersonRepository.create.mockRejectedValue(violation);
            databaseUtil.isUniqueViolation.mockReturnValue(true);

            await expect(
                domain.createEventPerson({ ...validInput }),
            ).rejects.toBeInstanceOf(EventPersonAlreadyExistsException);
        });

        it('wraps an unknown create failure in AppUnknownException', async () => {
            eventDomain.getOneById.mockResolvedValue(buildEvent());
            personTypeDomain.assertUsable.mockResolvedValue(buildPersonType());
            eventPersonRepository.create.mockRejectedValue(
                new Error('connection lost'),
            );

            await expect(
                domain.createEventPerson({ ...validInput }),
            ).rejects.toBeInstanceOf(AppUnknownException);
        });
    });

    describe('moveStage', () => {
        it('moves the event person to the asked stage', async () => {
            const eventPerson = buildEventPerson();
            eventPersonRepository.findOneById.mockResolvedValue(eventPerson);
            const moved = buildEventPerson({
                stageId: '9f8e7d6c-5b4a-4c3b-8a9f-0e1d2c3b4a5f',
            });
            eventPersonRepository.updateById.mockResolvedValue(moved);

            await expect(
                domain.moveStage(eventPersonId, moved.stageId),
            ).resolves.toBe(moved);
            expect(eventPersonRepository.updateById).toHaveBeenCalledWith(
                eventPersonId,
                { stageId: moved.stageId },
            );
        });

        it('throws EventPersonNotFoundException when it is missing', async () => {
            eventPersonRepository.findOneById.mockResolvedValue(null);

            await expect(
                domain.moveStage(eventPersonId, stageId),
            ).rejects.toBeInstanceOf(EventPersonNotFoundException);
            expect(eventPersonRepository.updateById).not.toHaveBeenCalled();
        });
    });

    describe('moveStageInTx', () => {
        it('moves the event person inside the given transaction', async () => {
            const tx = {} as IDatabaseTransactionClient;
            const moved = buildEventPerson({
                stageId: '9f8e7d6c-5b4a-4c3b-8a9f-0e1d2c3b4a5f',
            });
            eventPersonRepository.updateByIdInTx.mockResolvedValue(moved);

            await expect(
                domain.moveStageInTx(tx, eventPersonId, moved.stageId),
            ).resolves.toBe(moved);
            expect(eventPersonRepository.updateByIdInTx).toHaveBeenCalledWith(
                tx,
                eventPersonId,
                { stageId: moved.stageId },
            );
        });

        it('throws EventPersonNotFoundException when no row is updated', async () => {
            eventPersonRepository.updateByIdInTx.mockResolvedValue(null);

            await expect(
                domain.moveStageInTx(
                    {} as IDatabaseTransactionClient,
                    eventPersonId,
                    stageId,
                ),
            ).rejects.toBeInstanceOf(EventPersonNotFoundException);
        });
    });

    describe('getEventPersonById', () => {
        it('returns the event person when it exists', async () => {
            const eventPerson = buildEventPerson();
            eventPersonRepository.findOneById.mockResolvedValue(eventPerson);

            await expect(
                domain.getEventPersonById(eventPersonId),
            ).resolves.toBe(eventPerson);
        });

        it('throws EventPersonNotFoundException when missing', async () => {
            eventPersonRepository.findOneById.mockResolvedValue(null);

            await expect(
                domain.getEventPersonById(eventPersonId),
            ).rejects.toBeInstanceOf(EventPersonNotFoundException);
        });
    });

    describe('countByWorkflowId', () => {
        it('delegates to the repository', async () => {
            eventPersonRepository.countByWorkflowId.mockResolvedValue(3);

            await expect(domain.countByWorkflowId(workflowId)).resolves.toBe(3);
            expect(
                eventPersonRepository.countByWorkflowId,
            ).toHaveBeenCalledWith(workflowId);
        });
    });

    describe('countByStageId', () => {
        it('delegates to the repository', async () => {
            eventPersonRepository.countByStageId.mockResolvedValue(5);

            await expect(domain.countByStageId(stageId)).resolves.toBe(5);
            expect(eventPersonRepository.countByStageId).toHaveBeenCalledWith(
                stageId,
            );
        });
    });

    describe('getEventPersonsByStageIds', () => {
        it('delegates to the repository', async () => {
            const details = [buildEventPerson()];
            eventPersonRepository.findAllByEventIdAndStageIds.mockResolvedValue(
                details,
            );

            await expect(
                domain.getEventPersonsByStageIds(eventId, [stageId]),
            ).resolves.toBe(details);
            expect(
                eventPersonRepository.findAllByEventIdAndStageIds,
            ).toHaveBeenCalledWith(eventId, [stageId]);
        });
    });

    describe('updatePerson', () => {
        it('updates only the provided fields with normalisation', async () => {
            const detail = buildDetail();
            const dto = updateDtoOf({
                email: '  NEW@club.dz  ',
                organization: ' Nexa ',
            });
            eventPersonRepository.findOneDetailById
                .mockResolvedValueOnce(detail)
                .mockResolvedValueOnce(
                    buildDetail({
                        email: 'new@club.dz',
                        organization: 'Nexa',
                    }),
                );
            const updated = buildPerson({ email: 'new@club.dz' });
            personRepository.updateById.mockResolvedValue(updated);

            const refreshed = await domain.updatePerson(eventPersonId, dto);

            expect(refreshed.email).toBe('new@club.dz');
            expect(refreshed.organization).toBe('Nexa');
            const call = personRepository.updateById.mock.calls[0] as
                [string, IPersonUpdateData] | undefined;
            expect(call?.[0]).toBe(personId);
            expect(call?.[1]?.email).toBe('new@club.dz');
            expect(call?.[1]?.organization).toBe('Nexa');
            expect(call?.[1]?.name).toBeUndefined();
        });

        it('updates the Discord ID of the person', async () => {
            const detail = buildDetail();
            const dto = updateDtoOf({ discordId: '123456789012345678' });
            eventPersonRepository.findOneDetailById
                .mockResolvedValueOnce(detail)
                .mockResolvedValueOnce(
                    buildDetail({ discordId: '123456789012345678' }),
                );
            personRepository.updateById.mockResolvedValue(
                buildPerson({ discordId: '123456789012345678' }),
            );

            const refreshed = await domain.updatePerson(eventPersonId, dto);

            expect(refreshed.discordId).toBe('123456789012345678');
        });

        it('throws EventPersonNotFoundException when it is missing', async () => {
            eventPersonRepository.findOneDetailById.mockResolvedValue(null);

            await expect(
                domain.updatePerson(eventPersonId, updateDtoOf({})),
            ).rejects.toBeInstanceOf(EventPersonNotFoundException);
        });

        it('throws PersonEmailTakenException when the email belongs to another person', async () => {
            eventPersonRepository.findOneDetailById.mockResolvedValue(
                buildDetail(),
            );
            personRepository.findOneByEmail.mockResolvedValue(
                buildPerson({ id: otherPersonId }),
            );

            await expect(
                domain.updatePerson(
                    eventPersonId,
                    updateDtoOf({ email: 'someone-else@club.dz' }),
                ),
            ).rejects.toBeInstanceOf(PersonEmailTakenException);
        });

        it('keeps the email when it still belongs to the same person', async () => {
            const detail = buildDetail();
            eventPersonRepository.findOneDetailById
                .mockResolvedValueOnce(detail)
                .mockResolvedValueOnce(detail);
            personRepository.findOneByEmail.mockResolvedValue(
                buildPerson({ id: personId }),
            );
            personRepository.updateById.mockResolvedValue(
                buildPerson({ id: personId }),
            );

            await expect(
                domain.updatePerson(
                    eventPersonId,
                    updateDtoOf({ email: detail.email }),
                ),
            ).resolves.toBe(detail);
        });

        it('throws PersonDiscordIdTakenException when the Discord ID belongs to another person', async () => {
            eventPersonRepository.findOneDetailById.mockResolvedValue(
                buildDetail(),
            );
            personRepository.findOneByDiscordId.mockResolvedValue(
                buildPerson({
                    id: otherPersonId,
                    discordId: '123456789012345678',
                }),
            );

            await expect(
                domain.updatePerson(
                    eventPersonId,
                    updateDtoOf({ discordId: '123456789012345678' }),
                ),
            ).rejects.toBeInstanceOf(PersonDiscordIdTakenException);
        });

        it('allows clearing the Discord ID even when a lookup rule never takes null', async () => {
            const detail = buildDetail({
                discordId: '123456789012345678',
            });
            eventPersonRepository.findOneDetailById
                .mockResolvedValueOnce(detail)
                .mockResolvedValueOnce(buildDetail({ discordId: null }));
            personRepository.updateById.mockResolvedValue(
                buildPerson({ discordId: null }),
            );

            const refreshed = await domain.updatePerson(
                eventPersonId,
                updateDtoOf({ discordId: null }),
            );

            expect(refreshed.discordId).toBeNull();
            expect(personRepository.findOneByDiscordId).not.toHaveBeenCalled();
        });

        it('throws PersonEmailTakenException from the unique violation on update', async () => {
            const detail = buildDetail();
            eventPersonRepository.findOneDetailById.mockResolvedValue(detail);
            const violation = {
                code: '23505',
                constraint: 'persons_email_unique',
            };
            personRepository.updateById.mockRejectedValue(violation);
            databaseUtil.isUniqueViolation.mockReturnValue(true);

            await expect(
                domain.updatePerson(
                    eventPersonId,
                    updateDtoOf({ email: 'taken@club.dz' }),
                ),
            ).rejects.toBeInstanceOf(PersonEmailTakenException);
        });

        it('throws EventArchivedException when the event is archived', async () => {
            eventPersonRepository.findOneDetailById.mockResolvedValue(
                buildDetail(),
            );
            eventDomain.getOneById.mockResolvedValue(
                buildEvent({
                    archivedAt: new Date('2026-11-05T00:00:00.000Z'),
                }),
            );

            await expect(
                domain.updatePerson(
                    eventPersonId,
                    updateDtoOf({ name: 'New' }),
                ),
            ).rejects.toBeInstanceOf(EventArchivedException);
            expect(personRepository.updateById).not.toHaveBeenCalled();
        });

        it('throws PersonNotFoundException, not a 500, when the person is gone', async () => {
            eventPersonRepository.findOneDetailById.mockResolvedValue(
                buildDetail(),
            );
            personRepository.updateById.mockResolvedValue(null);

            await expect(
                domain.updatePerson(
                    eventPersonId,
                    updateDtoOf({ name: 'New' }),
                ),
            ).rejects.toBeInstanceOf(PersonNotFoundException);
        });

        it('wraps an unknown update failure in AppUnknownException', async () => {
            eventPersonRepository.findOneDetailById.mockResolvedValue(
                buildDetail(),
            );
            personRepository.updateById.mockRejectedValue(
                new Error('connection lost'),
            );

            await expect(
                domain.updatePerson(
                    eventPersonId,
                    updateDtoOf({ name: 'New' }),
                ),
            ).rejects.toBeInstanceOf(AppUnknownException);
        });
    });

    describe('assignTeam', () => {
        it('assigns a team belonging to the event to a participant', async () => {
            const detail = buildDetail();
            eventPersonRepository.findOneDetailById
                .mockResolvedValueOnce(detail)
                .mockResolvedValueOnce(buildDetail({ teamId }));
            personTypeDomain.getOneById.mockResolvedValue(buildPersonType());
            teamDomain.getOneById.mockResolvedValue({
                id: teamId,
                eventId,
                archivedAt: null,
            });
            const updated = buildEventPerson({ teamId });
            eventPersonRepository.updateById.mockResolvedValue(updated);

            const refreshed = await domain.assignTeam(eventPersonId, {
                teamId,
            });

            expect(refreshed.teamId).toBe(teamId);
            expect(eventPersonRepository.updateById).toHaveBeenCalledWith(
                eventPersonId,
                { teamId, teamTypedName: null },
            );
        });

        it('records what the person typed when the team was matched by similarity', async () => {
            eventPersonRepository.findOneDetailById
                .mockResolvedValueOnce(buildDetail())
                .mockResolvedValueOnce(buildDetail({ teamId }));
            personTypeDomain.getOneById.mockResolvedValue(buildPersonType());
            teamDomain.getOneById.mockResolvedValue({
                id: teamId,
                eventId,
                archivedAt: null,
            });
            eventPersonRepository.updateById.mockResolvedValue(
                buildEventPerson({ teamId }),
            );

            await domain.assignTeam(
                eventPersonId,
                { teamId },
                { typedName: 'Alpah' },
            );

            expect(eventPersonRepository.updateById).toHaveBeenCalledWith(
                eventPersonId,
                { teamId, teamTypedName: 'Alpah' },
            );
        });

        it('clears what was typed when HR takes the person out of the team', async () => {
            eventPersonRepository.findOneDetailById
                .mockResolvedValueOnce(buildDetail({ teamId }))
                .mockResolvedValueOnce(buildDetail({ teamId: null }));
            eventPersonRepository.updateById.mockResolvedValue(
                buildEventPerson({ teamId: null }),
            );

            await domain.assignTeam(eventPersonId, { teamId: null });

            expect(eventPersonRepository.updateById).toHaveBeenCalledWith(
                eventPersonId,
                { teamId: null, teamTypedName: null },
            );
        });

        it('throws EventArchivedException when the event is archived', async () => {
            eventPersonRepository.findOneDetailById.mockResolvedValue(
                buildDetail(),
            );
            eventDomain.getOneById.mockResolvedValue(
                buildEvent({
                    archivedAt: new Date('2026-11-05T00:00:00.000Z'),
                }),
            );

            await expect(
                domain.assignTeam(eventPersonId, { teamId: null }),
            ).rejects.toBeInstanceOf(EventArchivedException);
            expect(eventPersonRepository.updateById).not.toHaveBeenCalled();
        });

        it('throws EventPersonNotParticipantException for a jury event person', async () => {
            eventPersonRepository.findOneDetailById.mockResolvedValue(
                buildDetail(),
            );
            personTypeDomain.getOneById.mockResolvedValue(
                buildPersonType({ name: 'jury', isBuiltin: false }),
            );

            await expect(
                domain.assignTeam(eventPersonId, { teamId }),
            ).rejects.toBeInstanceOf(EventPersonNotParticipantException);
            expect(teamDomain.getOneById).not.toHaveBeenCalled();
        });

        it('throws EventPersonNotParticipantException for a staff event person', async () => {
            eventPersonRepository.findOneDetailById.mockResolvedValue(
                buildDetail({ typeId: staffTypeId }),
            );
            personTypeDomain.getOneById.mockResolvedValue(
                buildPersonType({ id: staffTypeId, name: 'staff' }),
            );

            await expect(
                domain.assignTeam(eventPersonId, { teamId }),
            ).rejects.toBeInstanceOf(EventPersonNotParticipantException);
        });

        it('throws TeamArchivedException when the team is archived', async () => {
            eventPersonRepository.findOneDetailById.mockResolvedValue(
                buildDetail(),
            );
            personTypeDomain.getOneById.mockResolvedValue(buildPersonType());
            teamDomain.getOneById.mockResolvedValue({
                id: teamId,
                eventId,
                archivedAt: new Date('2026-10-15T00:00:00.000Z'),
            });

            await expect(
                domain.assignTeam(eventPersonId, { teamId }),
            ).rejects.toBeInstanceOf(TeamArchivedException);
            expect(eventPersonRepository.updateById).not.toHaveBeenCalled();
        });

        it('throws EventPersonTeamEventMismatchException when the team is from another event', async () => {
            eventPersonRepository.findOneDetailById.mockResolvedValue(
                buildDetail(),
            );
            personTypeDomain.getOneById.mockResolvedValue(buildPersonType());
            teamDomain.getOneById.mockResolvedValue({
                id: teamId,
                eventId: otherEventId,
                archivedAt: null,
            });

            await expect(
                domain.assignTeam(eventPersonId, { teamId }),
            ).rejects.toBeInstanceOf(EventPersonTeamEventMismatchException);
        });

        it('clears the team of an event person without the participant rule', async () => {
            const detail = buildDetail({ teamId, typeId: staffTypeId });
            eventPersonRepository.findOneDetailById
                .mockResolvedValueOnce(detail)
                .mockResolvedValueOnce(buildDetail({ teamId: null }));
            personTypeDomain.getOneById.mockResolvedValue(
                buildPersonType({ id: staffTypeId, name: 'staff' }),
            );
            eventPersonRepository.updateById.mockResolvedValue(
                buildEventPerson({ teamId: null }),
            );

            const refreshed = await domain.assignTeam(eventPersonId, {
                teamId: null,
            });

            expect(refreshed.teamId).toBeNull();
            expect(teamDomain.getOneById).not.toHaveBeenCalled();
        });

        it('throws TeamNotFoundException when the team is missing', async () => {
            eventPersonRepository.findOneDetailById.mockResolvedValue(
                buildDetail(),
            );
            personTypeDomain.getOneById.mockResolvedValue(buildPersonType());
            teamDomain.getOneById.mockRejectedValue(
                new TeamNotFoundException(),
            );

            await expect(
                domain.assignTeam(eventPersonId, { teamId }),
            ).rejects.toBeInstanceOf(TeamNotFoundException);
        });

        it('throws EventPersonNotFoundException when it is missing', async () => {
            eventPersonRepository.findOneDetailById.mockResolvedValue(null);

            await expect(
                domain.assignTeam(eventPersonId, { teamId: null }),
            ).rejects.toBeInstanceOf(EventPersonNotFoundException);
        });
    });

    it('returns the domain page from the repository untouched', async () => {
        const page = {
            data: [buildDetail()],
            total: 1,
            page: 1,
            pageSize: 20,
        };
        eventPersonRepository.findWithPaginationOffsetByStaff.mockResolvedValue(
            page,
        );
        const params = { page: 1, pageSize: 20, limit: 20, offset: 0 };

        await expect(
            domain.getListOffsetByStaff(params, { eventId }),
        ).resolves.toBe(page);
        expect(
            eventPersonRepository.findWithPaginationOffsetByStaff,
        ).toHaveBeenCalledWith(params, { eventId });
    });

    it("returns the repository's headcount of the event untouched", async () => {
        const summary = {
            total: 2,
            byType: [{ typeId: 'type', count: 2 }],
            byStage: [{ workflowId: 'flow', stageId: 'stage', count: 2 }],
            unresolvedMismatches: 1,
        };
        eventPersonRepository.summarizeByEventId.mockResolvedValue(summary);

        await expect(domain.getSummaryByEventId(eventId)).resolves.toBe(
            summary,
        );
        expect(eventPersonRepository.summarizeByEventId).toHaveBeenCalledWith(
            eventId,
        );
    });
});
