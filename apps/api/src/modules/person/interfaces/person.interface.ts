import type { InferSelectModel } from 'drizzle-orm';
import type { personTable } from '@modules/person/tables/person.table';

export type IPerson = InferSelectModel<typeof personTable>;
