import type { InferSelectModel } from 'drizzle-orm';
import type { personTable } from '@modules/person/tables/person.table';

export type IPerson = InferSelectModel<typeof personTable>;

export type IPersonInsertData = Pick<
    IPerson,
    'name' | 'email' | 'discordId' | 'organization'
>;

export type IPersonUpdateData = Partial<
    Pick<IPerson, 'name' | 'email' | 'discordId' | 'organization' | 'phone'>
>;
