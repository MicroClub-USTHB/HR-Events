import { seedPersonTypes } from '@migration/person-types.util';
import { personTypeTable } from '@modules/person/tables/person.type.table';
import { withIsolatedDatabase } from '@testint/support/isolation';

const expectedNames = [
    'staff',
    'participant',
    'jury',
    'mentor',
    'guest',
    'sponsor',
    'partner',
];

describe('person-types seed', () => {
    it('seeds the seven person types with the two built-ins', async () => {
        await withIsolatedDatabase(async database => {
            await seedPersonTypes(database.client);

            const rows = await database.client
                .select()
                .from(personTypeTable)
                .orderBy(personTypeTable.position);

            expect(rows.map(row => row.name)).toEqual(expectedNames);
            expect(rows.map(row => row.position)).toEqual([
                1, 2, 3, 4, 5, 6, 7,
            ]);
            expect(rows.map(row => row.isBuiltin)).toEqual([
                true,
                true,
                false,
                false,
                false,
                false,
                false,
            ]);
        });
    });

    it('running the seed twice keeps seven rows with the same ids', async () => {
        await withIsolatedDatabase(async database => {
            await seedPersonTypes(database.client);
            const first = await database.client
                .select()
                .from(personTypeTable)
                .orderBy(personTypeTable.position);

            await seedPersonTypes(database.client);
            const second = await database.client
                .select()
                .from(personTypeTable)
                .orderBy(personTypeTable.position);

            expect(second).toEqual(first);
            expect(second).toHaveLength(7);
        });
    });

    it('promotes a pre-existing staff row to a built-in at its seed position', async () => {
        await withIsolatedDatabase(async database => {
            const [existing] = await database.client
                .insert(personTypeTable)
                .values({ name: 'staff', position: 9, isBuiltin: false })
                .returning();

            await seedPersonTypes(database.client);

            const rows = await database.client
                .select()
                .from(personTypeTable)
                .orderBy(personTypeTable.position);
            const staff = rows.find(row => row.name === 'staff');

            expect(staff?.id).toBe(existing.id);
            expect(staff?.isBuiltin).toBe(true);
            expect(staff?.position).toBe(1);
            expect(rows).toHaveLength(7);
        });
    });

    it('un-archives a pre-existing archived staff row, but keeps other archived types archived', async () => {
        await withIsolatedDatabase(async database => {
            const archivedAt = new Date();
            await database.client.insert(personTypeTable).values([
                { name: 'staff', position: 9, archivedAt },
                { name: 'jury', position: 10, archivedAt },
            ]);

            await seedPersonTypes(database.client);

            const rows = await database.client.select().from(personTypeTable);
            const staff = rows.find(row => row.name === 'staff');
            const jury = rows.find(row => row.name === 'jury');

            expect(staff?.isBuiltin).toBe(true);
            expect(staff?.archivedAt).toBeNull();
            expect(jury?.archivedAt).toEqual(archivedAt);
        });
    });
});
