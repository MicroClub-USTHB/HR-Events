import type { DatabaseService } from '@common/database/services/database.service';
import { DatabaseUtil } from '@common/database/utils/database.util';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { McidMemberService } from '@common/mcid/services/mcid.member.service';
import { eventTable } from '@modules/event/tables/event.table';
import { EventSearchUtil } from '@modules/event/utils/event.search.util';
import { EventDomain } from '@modules/event/domains/event.domain';
import { EventRepository } from '@modules/event/repositories/event.repository';
import { EventMultiaiOutboxRepository } from '@modules/event/repositories/event.multiai-outbox.repository';
import { EventPhaseRepository } from '@modules/event/repositories/event.phase.repository';
import { personTypeTable } from '@modules/person/tables/person.type.table';
import { PersonDomain } from '@modules/person/domains/person.domain';
import { PersonTypeDomain } from '@modules/person/domains/person.type.domain';
import { EventPersonAlreadyExistsException } from '@modules/person/exceptions/person.event-person.already-exists.exception';
import { EventPersonNotParticipantException } from '@modules/person/exceptions/person.event-person.not-participant.exception';
import { EventPersonTeamEventMismatchException } from '@modules/person/exceptions/person.event-person.team-event-mismatch.exception';
import { PersonEmailTakenException } from '@modules/person/exceptions/person.email-taken.exception';
import { EventPersonRepository } from '@modules/person/repositories/person.event-person.repository';
import { PersonIdentityMismatchDomain } from '@modules/person/domains/person.identity-mismatch.domain';
import { PersonIdentityMismatchRepository } from '@modules/person/repositories/person.identity-mismatch.repository';
import { PersonRepository } from '@modules/person/repositories/person.repository';
import { PersonTypeRepository } from '@modules/person/repositories/person.type.repository';
import { teamTable } from '@modules/team/tables/team.table';
import { TeamDomain } from '@modules/team/domains/team.domain';
import { TeamRepository } from '@modules/team/repositories/team.repository';
import { PersonSearchUtil } from '@modules/person/utils/person.search.util';
import type { ITestDatabaseService } from '@testint/support/isolation';
import { withIsolatedDatabase } from '@testint/support/isolation';

const discordId = '412345678901234567';
const workflowId = 'c3d4e5f6-a7b8-4c9d-0e1f-2a3b4c5d6e70';
const intakeStageId = 'd4e5f6a7-b8c9-4d0e-1f2a-3b4c5d6e7081';

interface ISeed {
    domain: PersonDomain;
    typeId: string;
    personId: string;
    eventPersonId: string;
}

function buildDomains(database: ITestDatabaseService): {
    domain: PersonDomain;
} {
    const paginationService = new PaginationService();
    const databaseUtil = new DatabaseUtil();
    const personRepository = new PersonRepository(database as DatabaseService);
    const eventPersonRepository = new EventPersonRepository(
        database as DatabaseService,
        paginationService,
        new PersonSearchUtil(),
    );
    const eventDomain = new EventDomain(
        new EventRepository(
            database as DatabaseService,
            paginationService,
            new EventSearchUtil(),
        ),
        new EventPhaseRepository(database as DatabaseService),
        databaseUtil,
        new EventMultiaiOutboxRepository(database as DatabaseService),
    );
    const teamDomain = new TeamDomain(
        new TeamRepository(database as DatabaseService, paginationService),
        eventDomain,
        databaseUtil,
    );
    const personTypeDomain = new PersonTypeDomain(
        new PersonTypeRepository(
            database as DatabaseService,
            paginationService,
        ),
        databaseUtil,
    );
    const mcidMemberService = {
        getMember: vi.fn(),
    } as unknown as McidMemberService;
    const domain = new PersonDomain(
        personRepository,
        eventPersonRepository,
        personTypeDomain,
        eventDomain,
        teamDomain,
        mcidMemberService,
        databaseUtil,
        new PersonIdentityMismatchDomain(
            new PersonIdentityMismatchRepository(
                database as DatabaseService,
                paginationService,
            ),
        ),
    );

    return { domain };
}

async function insertEvent(
    database: ITestDatabaseService,
    name = 'Hackathon',
): Promise<{ id: string }> {
    const rows = await database.client
        .insert(eventTable)
        .values({
            name,
            startsAt: new Date('2026-11-01T09:00:00.000Z'),
            endsAt: new Date('2026-11-02T18:00:00.000Z'),
            location: 'campus',
        })
        .returning();

    return { id: rows[0]!.id };
}

async function insertPersonType(
    database: ITestDatabaseService,
    name: string,
): Promise<string> {
    const rows = await database.client
        .insert(personTypeTable)
        .values({ name, position: 9 })
        .returning();

    return rows[0]!.id;
}

async function seedEventPerson(
    database: ITestDatabaseService,
    eventId: string,
    typeName: 'participant' | 'jury',
    email = 'aya@club.dz',
    discordId: string | null = null,
): Promise<ISeed> {
    const typeId = await insertPersonType(database, typeName);
    const person = await new PersonRepository(
        database as DatabaseService,
    ).create({
        name: 'Aya Benali',
        email,
        discordId,
        organization: null,
    });
    const { domain } = buildDomains(database);
    const eventPerson = await domain.createEventPerson({
        eventId,
        personId: person.id,
        typeId,
        workflowId,
        stageId: intakeStageId,
    });

    return {
        domain,
        typeId,
        personId: person.id,
        eventPersonId: eventPerson.id,
    };
}

async function insertTeam(
    database: ITestDatabaseService,
    eventId: string,
): Promise<string> {
    const rows = await database.client
        .insert(teamTable)
        .values({ eventId, name: 'Blue' })
        .returning();

    return rows[0]!.id;
}

describe('PersonDomain', () => {
    it('creates the person with a lower-cased trimmed email and reuses it by normalised email', async () => {
        await withIsolatedDatabase(async database => {
            const { domain } = buildDomains(database);

            const created = await domain.matchOrCreatePerson({
                name: '  Aya Benali  ',
                email: '  AYA@club.dz  ',
                discordId: null,
                organization: null,
            });

            const reused = await domain.matchOrCreatePerson({
                name: 'Aya Benali',
                email: 'AYA@club.dz',
                discordId: null,
                organization: null,
            });

            expect(created.email).toBe('aya@club.dz');
            expect(created.name).toBe('Aya Benali');
            expect(reused.id).toBe(created.id);
        });
    });

    it('reuses the person matched by Discord ID even when the email differs', async () => {
        await withIsolatedDatabase(async database => {
            const { domain } = buildDomains(database);
            const byDiscord = await domain.matchOrCreatePerson({
                name: 'Aya Benali',
                email: 'aya@club.dz',
                discordId,
                organization: null,
            });

            const found = await domain.matchOrCreatePerson({
                name: 'Aya Benali',
                email: 'other@club.dz',
                discordId,
                organization: null,
            });

            expect(found.id).toBe(byDiscord.id);
            expect(found.email).toBe('aya@club.dz');
        });
    });

    it('records one unresolved mismatch for a Discord ID and email pointing at two persons', async () => {
        await withIsolatedDatabase(async database => {
            const { domain } = buildDomains(database);
            const event = await insertEvent(database);
            const a = await domain.matchOrCreatePerson({
                name: 'Aya',
                email: 'aya@club.dz',
                discordId,
                organization: null,
            });
            const b = await domain.matchOrCreatePerson({
                name: 'Aya B',
                email: 'b@club.dz',
                discordId: null,
                organization: null,
            });
            const input = {
                name: 'Aya',
                email: 'b@club.dz',
                discordId,
                organization: null,
                eventId: event.id,
                source: 'submission' as const,
            };

            const first = await domain.matchOrCreatePerson(input);
            await domain.matchOrCreatePerson(input);

            expect(first.id).toBe(a.id);
            const list = await new PersonIdentityMismatchRepository(
                database as DatabaseService,
                new PaginationService(),
            ).findWithPaginationOffsetByStaff(
                new PaginationService().offset({ page: 1, pageSize: 10 }),
                { eventId: event.id, resolved: false },
            );
            expect(list.data).toHaveLength(1);
            expect(list.data[0]).toMatchObject({
                keptPersonId: a.id,
                otherPersonId: b.id,
                source: 'submission',
            });
        });
    });

    it('reuses the email person when the Discord ID matches nobody', async () => {
        await withIsolatedDatabase(async database => {
            const { domain } = buildDomains(database);
            const byEmail = await domain.matchOrCreatePerson({
                name: 'Nour Amrani',
                email: 'nour@club.dz',
                discordId: null,
                organization: null,
            });

            const found = await domain.matchOrCreatePerson({
                name: 'Nour',
                email: 'NOUR@club.dz',
                discordId,
                organization: null,
            });

            expect(found.id).toBe(byEmail.id);
            expect(found.discordId).toBeNull();
        });
    });

    it('finds the event person of a submitter through the Discord ID first, then the email', async () => {
        await withIsolatedDatabase(async database => {
            const event = await insertEvent(database);
            const { domain, eventPersonId } = await seedEventPerson(
                database,
                event.id,
                'participant',
                'aya@club.dz',
                discordId,
            );

            const byDiscord = await domain.findBySubmitter(event.id, {
                discordId,
                email: 'unrelated@club.dz',
            });
            expect(byDiscord?.id).toBe(eventPersonId);

            const byEmail = await domain.findBySubmitter(event.id, {
                discordId: null,
                email: 'AYA@club.dz',
            });
            expect(byEmail?.id).toBe(eventPersonId);

            const missing = await domain.findBySubmitter(event.id, {
                discordId: '999999999999999999',
                email: 'stranger@club.dz',
            });
            expect(missing).toBeNull();
        });
    });

    it('refuses a second event person for the same event and person', async () => {
        await withIsolatedDatabase(async database => {
            const event = await insertEvent(database);
            const { domain, typeId, personId } = await seedEventPerson(
                database,
                event.id,
                'participant',
            );

            const caught = await domain
                .createEventPerson({
                    eventId: event.id,
                    personId,
                    typeId,
                    workflowId,
                    stageId: intakeStageId,
                })
                .catch((error: unknown) => error);

            expect(caught).toBeInstanceOf(EventPersonAlreadyExistsException);
        });
    });

    it('refuses a team for a non-participant event person', async () => {
        await withIsolatedDatabase(async database => {
            const event = await insertEvent(database);
            const { domain, typeId, personId } = await seedEventPerson(
                database,
                event.id,
                'jury',
            );
            const teamId = await insertTeam(database, event.id);

            const caught = await domain
                .createEventPerson({
                    eventId: event.id,
                    personId,
                    typeId,
                    workflowId,
                    stageId: intakeStageId,
                    teamId,
                })
                .catch((error: unknown) => error);

            expect(caught).toBeInstanceOf(EventPersonNotParticipantException);
        });
    });

    it('assigns the event team to a participant and refuses another event', async () => {
        await withIsolatedDatabase(async database => {
            const event = await insertEvent(database);
            const { domain, eventPersonId } = await seedEventPerson(
                database,
                event.id,
                'participant',
            );
            const teamId = await insertTeam(database, event.id);

            const assigned = await domain.assignTeam(eventPersonId, {
                teamId,
            });
            expect(assigned.teamId).toBe(teamId);

            const otherEvent = await insertEvent(database, 'Launch');
            const otherTeamId = await insertTeam(database, otherEvent.id);

            const caught = await domain
                .assignTeam(eventPersonId, { teamId: otherTeamId })
                .catch((error: unknown) => error);

            expect(caught).toBeInstanceOf(
                EventPersonTeamEventMismatchException,
            );
        });
    });

    it('moves the event person to a stage and edits the person through it', async () => {
        await withIsolatedDatabase(async database => {
            const event = await insertEvent(database);
            const { domain, eventPersonId } = await seedEventPerson(
                database,
                event.id,
                'participant',
            );
            const other = await domain.matchOrCreatePerson({
                name: 'Nour Amrani',
                email: 'nour@club.dz',
                discordId: null,
                organization: null,
            });

            const moved = await domain.moveStage(
                eventPersonId,
                'd4e5f6a7-b8c9-4d0e-1f2a-3b4c5d6e7099',
            );
            expect(moved.stageId).toBe('d4e5f6a7-b8c9-4d0e-1f2a-3b4c5d6e7099');

            const updated = await domain.updatePerson(eventPersonId, {
                organization: 'Nexa',
                phone: '0555',
            });
            expect(updated.organization).toBe('Nexa');
            expect(updated.phone).toBe('0555');

            const taken = await domain
                .updatePerson(eventPersonId, { email: other.email })
                .catch((error: unknown) => error);
            expect(taken).toBeInstanceOf(PersonEmailTakenException);
        });
    });
});
