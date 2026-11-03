import type { IDatabaseClient } from '@common/database/interfaces/database.interface';
import { PersonBuiltinTypeKey } from '@modules/person/constants/person.constant';
import { personTypeTable } from '@modules/person/tables/person.type.table';

const PersonTypeSeedRows = [
    { name: PersonBuiltinTypeKey.staff, position: 1, isBuiltin: true },
    { name: PersonBuiltinTypeKey.participant, position: 2, isBuiltin: true },
    { name: 'jury', position: 3, isBuiltin: false },
    { name: 'mentor', position: 4, isBuiltin: false },
    { name: 'guest', position: 5, isBuiltin: false },
    { name: 'sponsor', position: 6, isBuiltin: false },
    { name: 'partner', position: 7, isBuiltin: false },
];

export async function seedPersonTypes(
    database: IDatabaseClient,
): Promise<void> {
    for (const row of PersonTypeSeedRows) {
        await database
            .insert(personTypeTable)
            .values(row)
            .onConflictDoUpdate({
                target: personTypeTable.name,
                // A built-in can never be archived again (it is locked), so the seed un-archives it.
                set: row.isBuiltin
                    ? {
                          isBuiltin: true,
                          position: row.position,
                          archivedAt: null,
                      }
                    : { isBuiltin: false, position: row.position },
            });
    }
}
