import type { DatabaseService } from '@common/database/services/database.service';
import { PaginationService } from '@common/pagination/services/pagination.service';
import { eventTable } from '@modules/event/tables/event.table';
import { EventPersonRepository } from '@modules/person/repositories/person.event-person.repository';
import { PersonIdentityMismatchRepository } from '@modules/person/repositories/person.identity-mismatch.repository';
import { PersonRepository } from '@modules/person/repositories/person.repository';
import { personTypeTable } from '@modules/person/tables/person.type.table';
import { PersonSearchUtil } from '@modules/person/utils/person.search.util';
import type { ITestDatabaseService } from '@testint/support/isolation';
import { withIsolatedDatabase } from '@testint/support/isolation';

const workflowId = 'c3d4e5f6-a7b8-4c9d-0e1f-2a3b4c5d6e70';
const stageId = 'd4e5f6a7-b8c9-4d0e-1f2a-3b4c5d6e7081';
const firstPage = new PaginationService().offset({ page: 1, pageSize: 10 });

async function seed(database: ITestDatabaseService) {
    const client = database as DatabaseService;
    const paginationService = new PaginationService();
    const persons = new PersonRepository(client);
    const eventPersons = new EventPersonRepository(
        client,
        paginationService,
        new PersonSearchUtil(),
    );
    const mismatches = new PersonIdentityMismatchRepository(
        client,
        paginationService,
    );
    const events = await database.client
        .insert(eventTable)
        .values({
            name: 'Hackathon',
            startsAt: new Date('2026-11-01T09:00:00.000Z'),
            endsAt: new Date('2026-11-02T18:00:00.000Z'),
            location: 'campus',
        })
        .returning();
    const eventId = events[0]!.id;
    const types = await database.client
        .insert(personTypeTable)
        .values({ name: 'jury', position: 9 })
        .returning();
    const kept = await persons.create({
        name: 'Aya',
        email: 'aya@club.dz',
        discordId: '412345678901234567',
        organization: null,
    });
    const other = await persons.create({
        name: 'Aya B',
        email: 'other@club.dz',
        discordId: null,
        organization: 'Nexa',
    });
    const keptLink = await eventPersons.create({
        eventId,
        personId: kept.id,
        typeId: types[0]!.id,
        workflowId,
        stageId,
    });

    return {
        mismatches,
        eventPersons,
        eventId,
        typeId: types[0]!.id,
        kept,
        other,
        keptLink,
    };
}

describe('PersonIdentityMismatchRepository (integration)', () => {
    it('records a pair once and only moves last_seen_at on a repeat', async () => {
        await withIsolatedDatabase(async database => {
            const { mismatches, eventId, kept, other } = await seed(database);
            const input = {
                keptPersonId: kept.id,
                otherPersonId: other.id,
                eventId,
                source: 'submission' as const,
            };

            const first = (await mismatches.record(input))!;
            const second = (await mismatches.record(input))!;

            expect(second.id).toBe(first.id);
            expect(second.firstSeenAt).toEqual(first.firstSeenAt);
            expect(second.lastSeenAt.getTime()).toBeGreaterThanOrEqual(
                first.lastSeenAt.getTime(),
            );
            const list = await mismatches.findWithPaginationOffsetByStaff(
                firstPage,
                { eventId, resolved: false },
            );
            expect(list.data).toHaveLength(1);
        });
    });

    it('lists both persons side by side with the event person ids', async () => {
        await withIsolatedDatabase(async database => {
            const { mismatches, eventId, kept, other, keptLink } =
                await seed(database);
            await mismatches.record({
                keptPersonId: kept.id,
                otherPersonId: other.id,
                eventId,
                source: null,
            });

            const list = await mismatches.findWithPaginationOffsetByStaff(
                firstPage,
                { eventId, resolved: false },
            );

            expect(list.data[0]).toMatchObject({
                keptPerson: {
                    personId: kept.id,
                    eventPersonId: keptLink.id,
                    email: 'aya@club.dz',
                    discordId: '412345678901234567',
                },
                otherPerson: {
                    personId: other.id,
                    eventPersonId: null,
                    email: 'other@club.dz',
                    organization: 'Nexa',
                },
            });
        });
    });

    it('resolves once, hides the row by default, and allows a new record for the same pair', async () => {
        await withIsolatedDatabase(async database => {
            const { mismatches, eventId, kept, other } = await seed(database);
            const input = {
                keptPersonId: kept.id,
                otherPersonId: other.id,
                eventId,
                source: null,
            };
            const created = (await mismatches.record(input))!;

            const resolved = await mismatches.resolveById(
                created.id,
                '4123',
                false,
            );
            const again = await mismatches.resolveById(
                created.id,
                '4123',
                true,
            );

            expect(resolved?.resolvedBy).toBe('4123');
            expect(resolved?.resolvedAt).toBeInstanceOf(Date);
            expect(again).toBeNull();
            const open = await mismatches.findWithPaginationOffsetByStaff(
                firstPage,
                { eventId, resolved: false },
            );
            const done = await mismatches.findWithPaginationOffsetByStaff(
                firstPage,
                { eventId, resolved: true },
            );
            expect(open.data).toHaveLength(0);
            expect(done.data).toHaveLength(1);

            const reopened = await mismatches.record(input);
            expect(reopened?.id).not.toBe(created.id);
        });
    });

    it('flags the event person while an unresolved mismatch exists', async () => {
        await withIsolatedDatabase(async database => {
            const { mismatches, eventPersons, eventId, kept, other, keptLink } =
                await seed(database);
            expect(
                (await eventPersons.findOneDetailById(keptLink.id))
                    ?.hasUnresolvedMismatch,
            ).toBe(false);

            const created = await mismatches.record({
                keptPersonId: kept.id,
                otherPersonId: other.id,
                eventId,
                source: null,
            });
            expect(
                (await eventPersons.findOneDetailById(keptLink.id))
                    ?.hasUnresolvedMismatch,
            ).toBe(true);

            await mismatches.resolveById(created!.id, '4123', false);
            expect(
                (await eventPersons.findOneDetailById(keptLink.id))
                    ?.hasUnresolvedMismatch,
            ).toBe(false);
        });
    });

    it('shows the pair in another event that one of the persons is in', async () => {
        await withIsolatedDatabase(async database => {
            const { mismatches, eventPersons, eventId, typeId, kept, other } =
                await seed(database);
            await mismatches.record({
                keptPersonId: kept.id,
                otherPersonId: other.id,
                eventId,
                source: null,
            });
            const events = await database.client
                .insert(eventTable)
                .values({
                    name: 'Workshop',
                    startsAt: new Date('2026-12-01T09:00:00.000Z'),
                    endsAt: new Date('2026-12-01T18:00:00.000Z'),
                    location: 'campus',
                })
                .returning();
            const secondEventId = events[0]!.id;
            const otherLink = await eventPersons.create({
                eventId: secondEventId,
                personId: other.id,
                typeId,
                workflowId,
                stageId,
            });

            const list = await mismatches.findWithPaginationOffsetByStaff(
                firstPage,
                { eventId: secondEventId, resolved: false },
            );

            expect(list.data).toHaveLength(1);
            expect(list.data[0]).toMatchObject({
                keptPerson: { personId: kept.id, eventPersonId: null },
                otherPerson: {
                    personId: other.id,
                    eventPersonId: otherLink.id,
                },
            });
            expect(
                (await eventPersons.findOneDetailById(otherLink.id))
                    ?.hasUnresolvedMismatch,
            ).toBe(true);
            const unrelated = await database.client
                .insert(eventTable)
                .values({
                    name: 'Meetup',
                    startsAt: new Date('2026-12-05T09:00:00.000Z'),
                    endsAt: new Date('2026-12-05T18:00:00.000Z'),
                    location: 'campus',
                })
                .returning();
            const none = await mismatches.findWithPaginationOffsetByStaff(
                firstPage,
                { eventId: unrelated[0]!.id, resolved: false },
            );
            expect(none.data).toHaveLength(0);
        });
    });

    it('never records a dismissed pair again', async () => {
        await withIsolatedDatabase(async database => {
            const { mismatches, eventId, kept, other } = await seed(database);
            const input = {
                keptPersonId: kept.id,
                otherPersonId: other.id,
                eventId,
                source: null,
            };
            const created = (await mismatches.record(input))!;

            const dismissed = await mismatches.resolveById(
                created.id,
                '4123',
                true,
            );

            expect(dismissed?.dismissed).toBe(true);
            expect(await mismatches.record(input)).toBeNull();
            const open = await mismatches.findWithPaginationOffsetByStaff(
                firstPage,
                { eventId, resolved: false },
            );
            const done = await mismatches.findWithPaginationOffsetByStaff(
                firstPage,
                { eventId, resolved: true },
            );
            expect(open.data).toHaveLength(0);
            expect(done.data).toHaveLength(1);
        });
    });
});
