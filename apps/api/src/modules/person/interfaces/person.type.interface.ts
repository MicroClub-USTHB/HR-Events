import type { InferSelectModel } from 'drizzle-orm';
import type { personTypeTable } from '@modules/person/tables/person.type.table';

export type IPersonType = InferSelectModel<typeof personTypeTable>;
