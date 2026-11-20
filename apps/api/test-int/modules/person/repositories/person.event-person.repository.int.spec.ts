import { randomUUID } from 'node:crypto';
import type { DatabaseService } from '@common/database/services/database.service';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import { PaginationService } from '@common/pagination/services/pagination.service';
import { eventTable } from '@modules/event/tables/event.table';
import type {
    IPerson,
    IPersonInsertData,
} from '@modules/person/interfaces/person.interface';
import type {
    IEventPersonDetail,
    IEventPersonInsertData,
} from '@modules/person/interfaces/person.event-person.interface';
import { PersonRepository } from '@modules/person/repositories/person.repository';
import { EventPersonRepository } from '@modules/person/repositories/person.event-person.repository';
import { personTypeTable } from '@modules/person/tables/person.type.table';
import { PersonSearchUtil } from '@modules/person/utils/person.search.util';
import { readDatabaseUrl } from '@testint/support/database-url';
import type { ITestDatabaseService } from '@testint/support/isolation';
import { withIsolatedDatabase } from '@testint/support/isolation';

const eventId = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';
const workflowId = 'c3d4e5f6-a7b8-4c9d-0e1f-2a3b4c5d6e70';
const stageId = 'd4e5f6a7-b8c9-4d0e-1f2a-3b4c5d6e7081';
const otherStageId = 'e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e708192';
const teamBlueId = 'b8c9d0e1-f2a3-4b4c-9c5d-6e7081920305';

const defaultInsert: IEventPersonInsertData = {
    eventId,
    personId: '',
    typeId: '',
    workflowId,
    stageId,
};

const firstPage = new PaginationService().offset({ page: 1, pageSize: 10 });

async function insertEvent(database: ITestDatabaseService): Promise<IEventRow> {
    const rows = await database.client
        .insert(eventTable)
        .values({
            name: 'Hackathon',
            startsAt: new Date('2026-11-01T09:00:00.000Z'),
            endsAt: new Date('2026-11-02T18:00:00.000Z'),
            location: 'campus',
        })
        .returning();

    return { id: rows[0]!.id as string };
}

interface IEventRow {
    id: string;
}

async function insertPersonType(
    database: ITestDatabaseService,
    name: string,
): Promise<string> {
    await database.client
        .insert(personTypeTable)
        .values({ name, position: 9 })
        .onConflictDoNothing({ target: personTypeTable.name });

    const rows = await database.client
        .select({ id: personTypeTable.id })
        .from(personTypeTable)
        .where(eq(personTypeTable.name, name));

    return rows[0]!.id;
}

async function insertPerson(
    database: ITestDatabaseService,
    overrides: Partial<IPersonInsertData> = {},
): Promise<IPerson> {
    const repository = new PersonRepository(database as DatabaseService);

    return repository.create({
        name: 'Aya Benali',
        email: 'aya@club.dz',
        discordId: null,
        organization: null,
        ...overrides,
    });
}

function buildRepository(
    database: ITestDatabaseService,
): EventPersonRepository {
    return new EventPersonRepository(
        database as DatabaseService,
        new PaginationService(),
        new PersonSearchUtil(),
    );
}

function pgErrorCodeOf(error: unknown): string | undefined {
    let current: unknown = error;
    for (let depth = 0; depth < 3; depth++) {
        if (typeof current !== 'object' || current === null) {
            return undefined;
        }
        const code = (current as { code?: unknown }).code;
        if (typeof code === 'string') {
            return code;
        }
        current = (current as { cause?: unknown }).cause;
    }

    return undefined;
}

interface ISeed {
    database: ITestDatabaseService;
    personOverrides?: Partial<IPersonInsertData>;
    insertOverrides?: Partial<IEventPersonInsertData>;
}

async function seedEventPerson({
    database,
    personOverrides,
    insertOverrides,
}: ISeed): Promise<IEventPersonDetail> {
    const typeId = await insertPersonType(database, 'participant');
    const person = await insertPerson(database, personOverrides);
    const insert: IEventPersonInsertData = {
        ...defaultInsert,
        typeId,
        personId: person.id,
        ...insertOverrides,
    };
    const repository = buildRepository(database);
    const created = await repository.create(insert);
    const detail = await repository.findOneDetailById(created.id);

    if (!detail) {
        throw new Error('the event person detail was not reloaded');
    }

    return detail;
}

describe('EventPersonRepository', () => {
    it('persists an event person so its detail joins the person', async () => {
        await withIsolatedDatabase(async database => {
            const detail = await seedEventPerson({
                database,
                personOverrides: { discordId: '412345678901234567' },
                insertOverrides: {},
            });

            expect(detail.name).toBe('Aya Benali');
            expect(detail.email).toBe('aya@club.dz');
            expect(detail.discordId).toBe('412345678901234567');
            expect(detail.teamId).toBeNull();
        });
    });

    it('rejects the same person twice on one event with a unique violation', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const first = await seedEventPerson({
                database,
                personOverrides: { email: 'one@club.dz' },
                insertOverrides: {},
            });

            const error = await repository
                .create({
                    eventId,
                    personId: first.personId,
                    typeId: first.typeId,
                    workflowId,
                    stageId,
                })
                .catch((caught: unknown) => caught);

            expect(pgErrorCodeOf(error)).toBe('23505');
        });
    });

    it('accepts the same person on another event', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const first = await seedEventPerson({
                database,
                personOverrides: { email: 'one@club.dz' },
                insertOverrides: {},
            });
            const other = await insertEvent(database);

            const second = await repository.create({
                eventId: other.id,
                personId: first.personId,
                typeId: first.typeId,
                workflowId,
                stageId,
            });

            expect(second.id).not.toBe(first.id);
        });
    });

    it('keeps the workflow and stage references as plain uuid columns without foreign keys', async () => {
        await withIsolatedDatabase(async database => {
            const typeId = await insertPersonType(database, 'participant');
            const person = await insertPerson(database, {
                email: 'cross@club.dz',
            });

            const created = await buildRepository(database).create({
                eventId,
                personId: person.id,
                typeId,
                workflowId,
                stageId,
                teamId: teamBlueId,
            });

            expect(created.workflowId).toBe(workflowId);
            expect(created.stageId).toBe(stageId);
            expect(created.teamId).toBe(teamBlueId);
        });
    });

    it('summarises the people of one event by type and by stage', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const participantTypeId = await insertPersonType(
                database,
                'participant',
            );
            const staffTypeId = await insertPersonType(database, 'staff');
            const add = async (
                email: string,
                typeId: string,
                stage: string,
                event = eventId,
            ) => {
                const person = await insertPerson(database, { email });
                await repository.create({
                    ...defaultInsert,
                    eventId: event,
                    personId: person.id,
                    typeId,
                    stageId: stage,
                });
            };
            await add('one@club.dz', participantTypeId, stageId);
            await add('two@club.dz', participantTypeId, stageId);
            await add('three@club.dz', staffTypeId, otherStageId);
            // Someone on another event is not counted.
            const other = await insertEvent(database);
            await add('four@club.dz', participantTypeId, stageId, other.id);

            const summary = await repository.summarizeByEventId(eventId);

            expect(summary.total).toBe(3);
            expect(summary.byType).toEqual(
                expect.arrayContaining([
                    { typeId: participantTypeId, count: 2 },
                    { typeId: staffTypeId, count: 1 },
                ]),
            );
            expect(summary.byType).toHaveLength(2);
            expect(summary.byStage).toEqual(
                expect.arrayContaining([
                    { workflowId, stageId, count: 2 },
                    { workflowId, stageId: otherStageId, count: 1 },
                ]),
            );
            expect(summary.unresolvedMismatches).toBe(0);
        });
    });

    it('summarises an event without people as zeros', async () => {
        await withIsolatedDatabase(async database => {
            const summary =
                await buildRepository(database).summarizeByEventId(eventId);

            expect(summary).toEqual({
                total: 0,
                byType: [],
                byStage: [],
                unresolvedMismatches: 0,
            });
        });
    });

    it('lists only the event persons of the asked event', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const mine = await seedEventPerson({
                database,
                personOverrides: { email: 'one@club.dz' },
                insertOverrides: { eventId },
            });
            const other = await insertEvent(database);
            await seedEventPerson({
                database,
                personOverrides: { email: 'two@club.dz' },
                insertOverrides: { eventId: other.id },
            });

            const page = await repository.findWithPaginationOffsetByStaff(
                firstPage,
                { eventId },
            );
            const otherPage = await repository.findWithPaginationOffsetByStaff(
                firstPage,
                { eventId: other.id },
            );

            expect(page.data.map(eventPerson => eventPerson.id)).toEqual([
                mine.id,
            ]);
            expect(page.total).toBe(1);
            expect(otherPage.total).toBe(1);
        });
    });

    it('filters the list by stage, team and type', async () => {
        await withIsolatedDatabase(async database => {
            const juryTypeId = await insertPersonType(database, 'jury');
            const repository = buildRepository(database);
            const stageMatch = await seedEventPerson({
                database,
                personOverrides: { email: 'one@club.dz' },
                insertOverrides: { teamId: teamBlueId },
            });
            const typeMatch = await seedEventPerson({
                database,
                personOverrides: { email: 'two@club.dz' },
                insertOverrides: { stageId: otherStageId, typeId: juryTypeId },
            });

            const byStage = await repository.findWithPaginationOffsetByStaff(
                firstPage,
                { eventId, stageId },
            );
            const byTeam = await repository.findWithPaginationOffsetByStaff(
                firstPage,
                { eventId, teamId: teamBlueId },
            );
            const byType = await repository.findWithPaginationOffsetByStaff(
                firstPage,
                { eventId, personTypeId: juryTypeId },
            );

            expect(byStage.data.map(eventPerson => eventPerson.id)).toEqual([
                stageMatch.id,
            ]);
            expect(byTeam.data.map(eventPerson => eventPerson.id)).toEqual([
                stageMatch.id,
            ]);
            expect(byType.data.map(eventPerson => eventPerson.id)).toEqual([
                typeMatch.id,
            ]);
        });
    });

    it('searches the list by name or email', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const byName = await seedEventPerson({
                database,
                personOverrides: { name: 'Aya Benali', email: 'one@club.dz' },
                insertOverrides: {},
            });
            await seedEventPerson({
                database,
                personOverrides: { name: 'Nour Amrani', email: 'two@club.dz' },
                insertOverrides: {},
            });

            const namePage = await repository.findWithPaginationOffsetByStaff(
                firstPage,
                { eventId, search: 'benali' },
            );
            const emailPage = await repository.findWithPaginationOffsetByStaff(
                firstPage,
                { eventId, search: 'two@club' },
            );

            expect(namePage.data.map(eventPerson => eventPerson.id)).toEqual([
                byName.id,
            ]);
            expect(namePage.total).toBe(1);
            expect(emailPage.total).toBe(1);
            expect(emailPage.data[0]?.name).toBe('Nour Amrani');
        });
    });

    it('finds event person ids by stage, team and name search, and details by ids', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const aya = await seedEventPerson({
                database,
                personOverrides: { name: 'Aya Benali', email: 'one@club.dz' },
                insertOverrides: { teamId: teamBlueId },
            });
            const nour = await seedEventPerson({
                database,
                personOverrides: { name: 'Nour Amrani', email: 'two@club.dz' },
                insertOverrides: { stageId: otherStageId },
            });

            const all = await repository.findEventPersonIdsByFilter({
                eventId,
            });
            const byTeam = await repository.findEventPersonIdsByFilter({
                eventId,
                teamId: teamBlueId,
            });
            const byStage = await repository.findEventPersonIdsByFilter({
                eventId,
                stageId: otherStageId,
            });
            const byName = await repository.findEventPersonIdsByFilter({
                eventId,
                search: 'benali',
            });
            const otherEvent = await repository.findEventPersonIdsByFilter({
                eventId: randomUUID(),
            });
            const details = await repository.findDetailsByIds([nour.id]);

            expect(all.sort()).toEqual([aya.id, nour.id].sort());
            expect(byTeam).toEqual([aya.id]);
            expect(byStage).toEqual([nour.id]);
            expect(byName).toEqual([aya.id]);
            expect(otherEvent).toEqual([]);
            expect(details.map(detail => detail.name)).toEqual(['Nour Amrani']);
            expect(await repository.findDetailsByIds([])).toEqual([]);
        });
    });

    it('orders the list by creation time then id', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            await seedEventPerson({
                database,
                personOverrides: { email: 'one@club.dz' },
                insertOverrides: {},
            });
            await seedEventPerson({
                database,
                personOverrides: { email: 'two@club.dz' },
                insertOverrides: {},
            });

            const page = await repository.findWithPaginationOffsetByStaff(
                firstPage,
                { eventId },
            );
            const ids = page.data.map(eventPerson => eventPerson.id);

            expect(ids).toEqual([...ids].sort());
            expect(page.total).toBe(2);
        });
    });

    it('looks an event person up by event and person', async () => {
        await withIsolatedDatabase(async database => {
            const detail = await seedEventPerson({
                database,
                personOverrides: { email: 'one@club.dz' },
                insertOverrides: {},
            });

            const found = await buildRepository(
                database,
            ).findOneByEventIdAndPersonId(eventId, detail.personId);

            expect(found?.id).toBe(detail.id);
        });
    });

    it('moves the event person to a stage and clears the team', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const detail = await seedEventPerson({
                database,
                personOverrides: { email: 'one@club.dz' },
                insertOverrides: { teamId: teamBlueId },
            });

            const moved = await repository.updateById(detail.id, {
                stageId: otherStageId,
            });

            expect(moved?.stageId).toBe(otherStageId);
            expect(moved?.teamId).toBe(teamBlueId);

            const cleared = await repository.updateById(detail.id, {
                teamId: null,
            });

            expect(cleared?.teamId).toBeNull();
            expect(cleared?.stageId).toBe(otherStageId);
        });
    });

    it('answers null for a missing event person', async () => {
        await withIsolatedDatabase(async database => {
            await expect(
                buildRepository(database).findOneDetailById(
                    'eef7a1b2-c3d4-4e5f-8a9b-0c1d2e3f4a5b',
                ),
            ).resolves.toBeNull();
        });
    });
    it('locks the row so a concurrent stage move waits for the transaction', async () => {
        const pool = new Pool({ connectionString: readDatabaseUrl(), max: 2 });
        const database = drizzle(pool);
        const repository = new EventPersonRepository(
            { client: database } as unknown as DatabaseService,
            new PaginationService(),
            new PersonSearchUtil(),
        );
        const event = await pool.query(
            `insert into events (name, starts_at, ends_at, location)
             values ('Lock', now(), now(), 'campus') returning id`,
        );
        const person = await pool.query(
            `insert into persons (name, email) values ('Lock', 'lock@club.dz') returning id`,
        );
        const type = await pool.query(
            `insert into person_types (name, position) values ('lock-type', 99)
             returning id`,
        );
        const eventPerson = await pool.query(
            `insert into event_persons (event_id, person_id, type_id, workflow_id, stage_id)
             values ($1, $2, $3, $4, $5) returning id`,
            [
                event.rows[0].id,
                person.rows[0].id,
                type.rows[0].id,
                workflowId,
                stageId,
            ],
        );
        const id: string = eventPerson.rows[0].id;
        const other = await pool.connect();
        try {
            await database.transaction(async tx => {
                const locked = await repository.findOneByIdForUpdateInTx(
                    tx as unknown as IDatabaseTransactionClient,
                    id,
                );
                expect(locked?.stageId).toBe(stageId);

                // While the lock is held, another connection cannot move it.
                await other.query("set lock_timeout = '200ms'");
                await expect(
                    other.query(
                        'update event_persons set stage_id = $1 where id = $2',
                        [otherStageId, id],
                    ),
                ).rejects.toMatchObject({ code: '55P03' });
            });
        } finally {
            other.release();
            await pool.query('delete from event_persons where id = $1', [id]);
            await pool.query('delete from persons where id = $1', [
                person.rows[0].id,
            ]);
            await pool.query('delete from person_types where id = $1', [
                type.rows[0].id,
            ]);
            await pool.query('delete from events where id = $1', [
                event.rows[0].id,
            ]);
            await pool.end();
        }
    });
});
